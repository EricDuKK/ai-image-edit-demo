"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImageIcon, Plus, Filter, Grid, User, Loader2, CreditCard } from "lucide-react";
import { PaymentDialog } from "@/components/payment-dialog";
import { PaymentStatusDialog } from "@/components/payment-status-dialog";

interface GeneratedImage {
  id: string;
  prompt: string;
  imageUrl: string;
  aspectRatio: string;
  createdAt: Date;
  taskId?: string;
}

export default function ProtectedPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [userImages, setUserImages] = useState<GeneratedImage[]>([]);
  const [points, setPoints] = useState(0);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error' | 'warning', message: string } | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showPaymentStatusDialog, setShowPaymentStatusDialog] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState<string>('');

  useEffect(() => {
    checkUser();
  }, []);

  // 检查支付状态
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const payment = urlParams.get('payment');
    const order = urlParams.get('order');
    
    if (payment === 'success' && order) {
      setPaymentOrderId(order);
      setShowPaymentStatusDialog(true);
    }
  }, []);

  const checkUser = async () => {
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (error || !user || sessionError || !session) {
      router.push("/auth/login");
      return;
    }
    
    setUser(user);
    setSession(session);
    // 延迟加载用户点数和图片，给触发器时间创建记录
    setTimeout(async () => {
      await Promise.all([
        loadUserCredits(),
        loadUserImages()
      ]);
    }, 1000);
  };

  const loadUserCredits = async () => {
    const supabase = createClient();
    
    try {
      // 获取用户token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setPoints(5);
        return;
      }

      // 调用API获取用户点数
      const response = await fetch('/api/user/credits', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPoints(data.credits);
        localStorage.setItem(`user_credits_${user?.id}`, data.credits.toString());
      } else {
        // API调用失败，使用本地存储
        const localCredits = localStorage.getItem(`user_credits_${user?.id}`);
        if (localCredits) {
          setPoints(parseInt(localCredits));
        } else {
          setPoints(5);
          localStorage.setItem(`user_credits_${user?.id}`, '5');
        }
      }
    } catch (err) {
      // 发生异常时从本地存储加载或设置默认值
      const localCredits = localStorage.getItem(`user_credits_${user?.id}`);
      if (localCredits) {
        setPoints(parseInt(localCredits));
      } else {
        setPoints(5);
        localStorage.setItem(`user_credits_${user?.id}`, '5');
      }
    }
  };

  const updateUserCredits = async (creditChange: number) => {
    const supabase = createClient();
    
    try {
      // 获取用户token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return;
      }

      // 调用API更新用户点数
      const response = await fetch('/api/user/credits', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ creditChange })
      });

      if (response.ok) {
        const data = await response.json();
        setPoints(data.credits);
        localStorage.setItem(`user_credits_${user?.id}`, data.credits.toString());
      } else {
        // API调用失败，使用本地存储
        const currentCredits = points;
        const newCredits = currentCredits + creditChange;
        setPoints(newCredits);
        localStorage.setItem(`user_credits_${user?.id}`, newCredits.toString());
      }
    } catch (err) {
      // 发生异常时使用本地存储
      const currentCredits = points;
      const newCredits = currentCredits + creditChange;
      setPoints(newCredits);
      localStorage.setItem(`user_credits_${user?.id}`, newCredits.toString());
    }
  };

  const loadUserImages = async () => {
    const supabase = createClient();
    
    try {
      // 获取用户token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        // 如果没有token，从本地存储加载
        const savedImages = localStorage.getItem('userImages');
        if (savedImages) {
          const parsedImages = JSON.parse(savedImages);
          const imagesWithDates = parsedImages.map((image: any) => ({
            ...image,
            createdAt: new Date(image.createdAt)
          }));
          setUserImages(imagesWithDates);
        }
        return;
      }

      // 调用API获取用户图片历史
      const response = await fetch('/api/user/images', {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUserImages(data.images);
        // 同步到本地存储
        localStorage.setItem('userImages', JSON.stringify(data.images));
      } else {
        // API调用失败，从本地存储加载
        const savedImages = localStorage.getItem('userImages');
        if (savedImages) {
          const parsedImages = JSON.parse(savedImages);
          const imagesWithDates = parsedImages.map((image: any) => ({
            ...image,
            createdAt: new Date(image.createdAt)
          }));
          setUserImages(imagesWithDates);
        }
      }
    } catch (err) {
      // 发生异常时从本地存储加载
      const savedImages = localStorage.getItem('userImages');
      if (savedImages) {
        const parsedImages = JSON.parse(savedImages);
        const imagesWithDates = parsedImages.map((image: any) => ({
          ...image,
          createdAt: new Date(image.createdAt)
        }));
        setUserImages(imagesWithDates);
      }
    }
  };

  const saveUserImages = (images: GeneratedImage[]) => {
    setUserImages(images);
    localStorage.setItem('userImages', JSON.stringify(images));
  };

  const saveImageToDatabase = async (image: GeneratedImage) => {
    const supabase = createClient();
    
    try {
      // 获取用户token
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return;
      }

      // 调用API保存图片到数据库
      await fetch('/api/user/images', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: image.prompt,
          imageUrl: image.imageUrl,
          taskId: image.taskId,
          aspectRatio: image.aspectRatio,
          creditsUsed: 1
        })
      });
    } catch (err) {
      // 静默处理错误，不影响用户体验
    }
  };

  // 创建图片生成任务
  const createImageTask = async (prompt: string) => {
    if (!session?.access_token) {
      return { error: '用户未登录' };
    }

    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        prompt: prompt,
        model: "wan2.2-t2i-flash",
        n: 1,
        size: "1024*1024"
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '未知错误' }));
      console.error('创建任务失败:', response.status, errorData);
      return { error: errorData.error || '创建任务失败，请重试' };
    }

    const data = await response.json();
    return { success: true, task_id: data.task_id };
  };

  // 查询任务结果
  const queryTaskResult = async (taskId: string) => {
    const response = await fetch(`/api/query-task/${taskId}`);
    
    if (!response.ok) {
      return { error: '查询任务失败，请重试' };
    }

    const data = await response.json();
    return { success: true, data: data };
  };

  // 生成图片
  const generateImages = async () => {
    if (!prompt.trim()) {
      showAlert('warning', '请输入提示词');
      return;
    }

    if (points < 1) {
      showAlert('warning', '点数不足，请充值');
      return;
    }

    setIsGenerating(true);
    
    try {
      // 创建占位图片（只生成一张）
      const placeholderImage: GeneratedImage = {
        id: `placeholder-${Date.now()}`,
        prompt: prompt,
        imageUrl: '', // 空字符串表示占位
        aspectRatio: "1:1",
        createdAt: new Date(),
        taskId: 'pending'
      };

      // 添加到图片列表顶部
      const updatedImages = [placeholderImage, ...userImages];
      saveUserImages(updatedImages);

      // 创建任务
      const taskResult = await createImageTask(prompt);
      
      if (taskResult.error) {
        // 移除占位图片
        const finalImages = userImages.filter(img => img.taskId !== 'pending');
        saveUserImages(finalImages);
        setIsGenerating(false);
        showAlert('error', taskResult.error);
        return;
      }
      
      // 轮询查询结果
      const pollResult = async () => {
        try {
          const result = await queryTaskResult(taskResult.task_id);
          
          if (result.error) {
            // 移除占位图片
            const finalImages = userImages.filter(img => img.taskId !== taskResult.task_id);
            saveUserImages(finalImages);
            setIsGenerating(false);
            showAlert('error', result.error);
            return;
          }
          
          if (result.data.output.task_status === 'SUCCEEDED') {
            // 生成成功，更新图片（只取第一张）
            const generatedImage: GeneratedImage = {
              id: `generated-${Date.now()}`,
              prompt: result.data.output.results[0].orig_prompt,
              imageUrl: result.data.output.results[0].url,
              aspectRatio: "1:1",
              createdAt: new Date(),
              taskId: taskResult.task_id
            };

            // 移除占位图片，添加生成的图片
            const finalImages = [generatedImage, ...userImages];
            saveUserImages(finalImages);
            
            // 保存图片到数据库
            await saveImageToDatabase(generatedImage);
            
            // 注意：积分已在API中扣减，这里不需要再次扣减
            // 重新加载用户积分以更新显示
            await loadUserCredits();
            
            setIsGenerating(false);
            showAlert('success', '图片生成成功！');
          } else if (result.data.output.task_status === 'FAILED') {
            // 生成失败，移除占位图片
            const finalImages = userImages.filter(img => img.taskId !== taskResult.task_id);
            saveUserImages(finalImages);
            setIsGenerating(false);
            
            // 重新加载积分（以防积分被错误扣减）
            await loadUserCredits();
            
            // 显示失败原因
            const failureReason = result.data.output.failure_reason || '服务器处理失败';
            showAlert('error', `图片生成失败: ${failureReason}`);
          } else {
            // 继续轮询
            setTimeout(pollResult, 3000);
          }
        } catch (error) {
          // 移除占位图片
          const finalImages = userImages.filter(img => img.taskId !== taskResult.task_id);
          saveUserImages(finalImages);
          setIsGenerating(false);
          showAlert('error', '查询任务失败，请检查网络连接后重试');
        }
      };

      // 开始轮询
      setTimeout(pollResult, 3000);
      
    } catch (error) {
      // 移除占位图片
      const finalImages = userImages.filter(img => img.taskId !== 'pending');
      saveUserImages(finalImages);
      
      setIsGenerating(false);
      showAlert('error', '生成图片失败，请重试');
    }
  };

  // 点击图片显示放大效果
  const handleImageClick = (image: GeneratedImage) => {
    setSelectedImage(image);
  };

  // 关闭图片显示
  const closeImageDisplay = () => {
    setSelectedImage(null);
  };

  // 显示提示信息
  const showAlert = (type: 'success' | 'error' | 'warning', message: string) => {
    setAlertMessage({ type, message });
    // 3秒后自动隐藏
    setTimeout(() => {
      setAlertMessage(null);
    }, 3000);
  };

  // 支付成功回调
  const handlePaymentSuccess = async () => {
    // 重新加载用户积分
    await loadUserCredits();
    showAlert('success', '充值成功！积分已到账');
  };

  // 关闭提示信息
  const closeAlert = () => {
    setAlertMessage(null);
  };

  // 按日期分组图片
  const groupImagesByDate = (images: GeneratedImage[]) => {
    const groups: { [key: string]: GeneratedImage[] } = {};
    
    images.forEach(image => {
      const date = new Date(image.createdAt);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let dateKey: string;
      if (date.toDateString() === today.toDateString()) {
        dateKey = '今天';
      } else if (date.toDateString() === yesterday.toDateString()) {
        dateKey = '昨天';
      } else {
        dateKey = date.toLocaleDateString('zh-CN', { 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        });
      }
      
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(image);
    });
    
    return groups;
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      {/* 提示信息 */}
      {alertMessage && (
        <div className={`mb-4 p-4 rounded-lg flex items-center justify-between ${
          alertMessage.type === 'success' ? 'bg-green-100 text-green-800 border border-green-200' :
          alertMessage.type === 'error' ? 'bg-red-100 text-red-800 border border-red-200' :
          'bg-yellow-100 text-yellow-800 border border-yellow-200'
        }`}>
          <div className="flex items-center">
            {alertMessage.type === 'success' && (
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            )}
            {alertMessage.type === 'error' && (
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
            {alertMessage.type === 'warning' && (
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            <span>{alertMessage.message}</span>
          </div>
          <button
            onClick={closeAlert}
            className="ml-4 text-gray-500 hover:text-gray-700"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
      
      {/* 顶部输入区域 */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex-1 relative">
          <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder="你想要想象什么？"
            className="pl-12 pr-4 py-3 text-lg"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && generateImages()}
            disabled={isGenerating}
          />
        </div>
        <Button 
          className="px-6 py-3 text-lg font-medium"
          onClick={generateImages}
          disabled={isGenerating || !prompt.trim()}
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              生成中...
            </>
          ) : (
            '生成图片'
          )}
        </Button>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-lg">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span className="text-sm font-medium">{points}</span>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowPaymentDialog(true)}
          >
            <CreditCard className="w-4 h-4 mr-1" />
            充值
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <Filter className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <Grid className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon">
            <User className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* 图片展示区域 */}
      <div className="space-y-8">
        {userImages.length > 0 ? (
          (() => {
            const groupedImages = groupImagesByDate(userImages);
            const sortedDates = Object.keys(groupedImages).sort((a, b) => {
              if (a === '今天') return -1;
              if (b === '今天') return 1;
              if (a === '昨天') return -1;
              if (b === '昨天') return 1;
              return new Date(b).getTime() - new Date(a).getTime();
            });

            return sortedDates.map((dateKey) => (
              <div key={dateKey}>
                <h2 className="text-2xl font-bold mb-6">{dateKey}</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {groupedImages[dateKey].map((image) => (
                    <Card key={image.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                      <CardContent className="p-0">
                        <div 
                          className="aspect-square relative cursor-pointer"
                          onClick={() => image.imageUrl && handleImageClick(image)}
                        >
                          {image.imageUrl ? (
                            <img
                              src={image.imageUrl}
                              alt={image.prompt}
                              className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                              <div className="text-center">
                                <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-2" />
                                <p className="text-xs text-gray-500">生成中...</p>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-2">
                            {image.prompt}
                          </p>
                          <div className="flex items-center justify-between">
                            <Badge variant="secondary" className="text-xs">
                              {image.aspectRatio}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {image.createdAt instanceof Date 
                                ? image.createdAt.toLocaleTimeString('zh-CN', { 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                  })
                                : new Date(image.createdAt).toLocaleTimeString('zh-CN', { 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                  })
                              }
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
        </div>
      </div>
            ));
          })()
        ) : (
          <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                <Plus className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold mb-2">开始你的创作之旅</h3>
              <p className="text-gray-500 text-center mb-4">
                输入你的创意想法，让 AI 为你生成独特的图像作品
              </p>
              <Button 
                className="px-6 py-3 text-lg font-medium"
                onClick={() => {
                  setPrompt("一只可爱的小猫，坐在花园里，阳光明媚");
                  setTimeout(() => generateImages(), 100);
                }}
                disabled={isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    生成图片
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* 图片显示效果 */}
      {selectedImage && (
        <div 
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={closeImageDisplay}
        >
          <div className="relative max-w-4xl max-h-full">
            <img
              src={selectedImage.imageUrl}
              alt={selectedImage.prompt}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            
            {/* 关闭按钮 */}
            <button
              onClick={closeImageDisplay}
              className="absolute top-4 right-4 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow-lg transition-colors"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
      </div>
        </div>
      )}

      {/* 支付弹框 */}
      <PaymentDialog
        open={showPaymentDialog}
        onOpenChange={setShowPaymentDialog}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* 支付状态弹框 */}
      <PaymentStatusDialog
        open={showPaymentStatusDialog}
        onOpenChange={setShowPaymentStatusDialog}
        orderId={paymentOrderId}
        onSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
