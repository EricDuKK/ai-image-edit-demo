"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPaymentSuccess?: () => void;
}

export function PaymentDialog({ open, onOpenChange, onPaymentSuccess }: PaymentDialogProps) {
  const [selectedCredits, setSelectedCredits] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<string>('alipay');
  const [isLoading, setIsLoading] = useState(false);

  const paymentOptions = [
    { credits: 1, price: 0.1, label: '1个点数' },
    { credits: 5, price: 0.2, label: '5个点数' }
  ];

  const paymentTypes = [
    { type: 'alipay', label: '支付宝', icon: <CreditCard className="w-4 h-4" /> }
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
    setSelectedType('alipay');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader className="text-center pb-6">
          <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-full flex items-center justify-center mb-4">
            <CreditCard className="w-8 h-8 text-white" />
          </div>
          <DialogTitle className="text-2xl font-bold text-gray-900">充值点数</DialogTitle>
          <p className="text-gray-600 mt-2">选择充值数量，快速到账</p>
        </DialogHeader>
        
        <div className="space-y-8">
          {/* 选择充值数量 */}
          <div>
            <h3 className="text-lg font-semibold mb-4 text-center">选择充值数量</h3>
            <div className="grid grid-cols-2 gap-4">
              {paymentOptions.map((option) => (
                <div
                  key={option.credits}
                  className={`relative cursor-pointer transition-all duration-200 ${
                    selectedCredits === option.credits
                      ? 'ring-2 ring-blue-500 ring-offset-2 scale-105'
                      : 'hover:scale-105'
                  }`}
                  onClick={() => setSelectedCredits(option.credits)}
                >
                  <div className={`p-6 rounded-xl border-2 transition-all duration-200 ${
                    selectedCredits === option.credits
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'
                  }`}>
                    <div className="text-center space-y-3">
                      <div className="text-2xl font-bold text-gray-900">{option.label}</div>
                      <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r from-green-100 to-green-200 text-green-800">
                        ¥{option.price}
                      </div>
                      {selectedCredits === option.credits && (
                        <div className="absolute top-2 right-2">
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 支付方式 */}
          <div>
            <h3 className="text-sm font-medium mb-3">支付方式</h3>
            <div className="flex justify-center">
              <div className="flex items-center justify-center space-x-3 bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg px-6 py-4 w-full max-w-xs">
                <div className="flex items-center justify-center w-8 h-8 bg-blue-500 rounded-full">
                  <CreditCard className="w-4 h-4 text-white" />
                </div>
                <div className="text-center">
                  <div className="font-medium text-blue-900">支付宝</div>
                  <div className="text-xs text-blue-600">安全便捷</div>
                </div>
              </div>
            </div>
          </div>

          {/* 支付按钮 */}
          <div className="space-y-4">
            <Button
              className="w-full h-12 text-lg font-semibold bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl transition-all duration-200"
              onClick={handlePayment}
              disabled={!selectedCredits || !selectedType || isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                  处理中...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5 mr-2" />
                  立即支付 ¥{selectedCredits ? paymentOptions.find(opt => opt.credits === selectedCredits)?.price : '0.00'}
                </>
              )}
            </Button>

            <div className="bg-gray-50 rounded-lg p-4 text-center">
              <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 mb-2">
                <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">支付完成后将自动到账</span>
              </div>
              <div className="text-xs text-gray-500">
                如有问题请联系客服
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}