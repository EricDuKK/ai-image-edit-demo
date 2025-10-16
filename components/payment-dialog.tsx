"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Smartphone, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPaymentSuccess?: () => void;
}

export function PaymentDialog({ open, onOpenChange, onPaymentSuccess }: PaymentDialogProps) {
  const [selectedCredits, setSelectedCredits] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const paymentOptions = [
    { credits: 1, price: 0.1, label: '1个点数' },
    { credits: 5, price: 0.2, label: '5个点数' }
  ];

  const paymentTypes = [
    { type: 'alipay', label: '支付宝', icon: <CreditCard className="w-4 h-4" /> },
    { type: 'wxpay', label: '微信支付', icon: <Smartphone className="w-4 h-4" /> }
  ];

  const handlePayment = async () => {
    if (!selectedCredits || !selectedType) {
      return;
    }

    setIsLoading(true);
    
    try {
      // 获取用户token
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        throw new Error('用户未登录');
      }

      // 调用支付API
      const response = await fetch('/api/payment/url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          credits: selectedCredits,
          type: selectedType
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '创建支付失败');
      }

      const data = await response.json();
      
      console.log('支付URL生成成功:', data.payment_url);
      
      // 跳转到支付页面
      window.location.href = data.payment_url;
      
    } catch (error) {
      console.error('支付失败:', error);
      alert('支付失败，请重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedCredits(null);
    setSelectedType('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">充值点数</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* 选择充值数量 */}
          <div>
            <h3 className="text-sm font-medium mb-3">选择充值数量</h3>
            <div className="grid grid-cols-2 gap-3">
              {paymentOptions.map((option) => (
                <Button
                  key={option.credits}
                  variant={selectedCredits === option.credits ? "default" : "outline"}
                  className="h-auto p-4 flex flex-col items-center space-y-2"
                  onClick={() => setSelectedCredits(option.credits)}
                >
                  <div className="text-lg font-semibold">{option.label}</div>
                  <Badge variant="secondary">¥{option.price}</Badge>
                </Button>
              ))}
            </div>
          </div>

          {/* 选择支付方式 */}
          <div>
            <h3 className="text-sm font-medium mb-3">选择支付方式</h3>
            <div className="grid grid-cols-2 gap-3">
              {paymentTypes.map((type) => (
                <Button
                  key={type.type}
                  variant={selectedType === type.type ? "default" : "outline"}
                  className="h-auto p-4 flex items-center justify-center space-x-2"
                  onClick={() => setSelectedType(type.type)}
                >
                  {type.icon}
                  <span>{type.label}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* 支付按钮 */}
          <Button
            className="w-full"
            onClick={handlePayment}
            disabled={!selectedCredits || !selectedType || isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                处理中...
              </>
            ) : (
              `立即支付 ¥${selectedCredits ? paymentOptions.find(opt => opt.credits === selectedCredits)?.price : '0.00'}`
            )}
          </Button>

          <div className="text-xs text-muted-foreground text-center">
            支付完成后将自动到账，如有问题请联系客服
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}