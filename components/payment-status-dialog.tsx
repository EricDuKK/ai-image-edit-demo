"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, Clock, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface PaymentStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  onSuccess?: () => void;
}

type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';

export function PaymentStatusDialog({ open, onOpenChange, orderId, onSuccess }: PaymentStatusDialogProps) {
  const [status, setStatus] = useState<PaymentStatus>('PENDING');
  const [isLoading, setIsLoading] = useState(true);
  const [countdown, setCountdown] = useState(30);
  const [orderInfo, setOrderInfo] = useState<{ 
    status: string; 
    credits?: number;
    order_id?: string;
    money?: number;
    paid_at?: string;
  } | null>(null);

  useEffect(() => {
    if (!open || !orderId) return;

    let interval: NodeJS.Timeout | undefined;
    let countdownInterval: NodeJS.Timeout | undefined;

    const checkPaymentStatus = async () => {
      try {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.access_token) {
          throw new Error('用户未登录');
        }

        const response = await fetch(`/api/payment/status?order_id=${orderId}`, {
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
          },
        });

        if (!response.ok) {
          throw new Error('查询失败');
        }

        const data = await response.json();
        setOrderInfo(data);
        setStatus(data.status);

        if (data.status === 'SUCCESS') {
          setIsLoading(false);
          onSuccess?.();
          // 3秒后自动关闭
          setTimeout(() => {
            onOpenChange(false);
          }, 3000);
        } else if (data.status === 'FAILED' || data.status === 'CANCELLED') {
          setIsLoading(false);
        }
      } catch (error) {
        console.error('查询支付状态失败:', error);
        setIsLoading(false);
      }
    };

    // 立即检查一次
    checkPaymentStatus();

    // 每2秒检查一次
    // eslint-disable-next-line prefer-const
    interval = setInterval(checkPaymentStatus, 2000);

    // 倒计时
    // eslint-disable-next-line prefer-const
    countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          setIsLoading(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (interval) clearInterval(interval);
      if (countdownInterval) clearInterval(countdownInterval);
    };
  }, [open, orderId, onSuccess, onOpenChange]);

  const getStatusIcon = () => {
    switch (status) {
      case 'SUCCESS':
        return <CheckCircle className="w-12 h-12 text-green-500" />;
      case 'FAILED':
      case 'CANCELLED':
        return <XCircle className="w-12 h-12 text-red-500" />;
      default:
        return <Clock className="w-12 h-12 text-blue-500" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'SUCCESS':
        return '支付成功！';
      case 'FAILED':
        return '支付失败';
      case 'CANCELLED':
        return '支付已取消';
      default:
        return '等待支付中...';
    }
  };

  const getStatusDescription = () => {
    switch (status) {
      case 'SUCCESS':
        return `恭喜！您已成功充值 ${orderInfo?.credits || 0} 个点数，积分已到账。`;
      case 'FAILED':
        return '支付过程中出现问题，请重试或联系客服。';
      case 'CANCELLED':
        return '您已取消支付，如需充值请重新操作。';
      default:
        return `请在 ${countdown} 秒内完成支付，超时后将自动关闭。`;
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    // 清除URL参数
    const url = new URL(window.location.href);
    url.searchParams.delete('payment');
    url.searchParams.delete('order');
    window.history.replaceState({}, '', url.toString());
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">支付状态</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center space-y-4 py-6">
          {isLoading ? (
            <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
          ) : (
            getStatusIcon()
          )}
          
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">{getStatusText()}</h3>
            <p className="text-sm text-muted-foreground">{getStatusDescription()}</p>
          </div>

          {status === 'SUCCESS' && orderInfo && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 w-full">
              <div className="text-sm text-green-800">
                <div>订单号: {orderInfo.order_id}</div>
                <div>充值点数: {orderInfo.credits} 个</div>
                <div>支付金额: ¥{orderInfo.money}</div>
                <div>支付时间: {orderInfo.paid_at ? new Date(orderInfo.paid_at).toLocaleString() : '未知'}</div>
              </div>
            </div>
          )}

          {!isLoading && (
            <Button onClick={handleClose} className="w-full">
              {status === 'SUCCESS' ? '完成' : '关闭'}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}