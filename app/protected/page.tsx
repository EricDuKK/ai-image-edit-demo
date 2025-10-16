"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImageIcon, Plus, Filter, Grid, User, Loader2 } from "lucide-react";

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
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [userImages, setUserImages] = useState<GeneratedImage[]>([]);
  const [points, setPoints] = useState(0);
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);

  useEffect(() => {
    checkUser();
    loadUserImages();
  }, []);

  const checkUser = async () => {
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      router.push("/auth/login");
      return;
    }
    
    setUser(user);
    // 延迟加载用户点数，给触发器时间创建记录
    setTimeout(() => {
      loadUserCredits(user.id);
    }, 1000);
  };

  const loadUserCredits = async (userId: string) => {
    const supabase = createClient();
    
    try {
      // 首先检查用户是否已登录
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setPoints(5);
        return;
      }
      
      // 尝试从数据库加载
      const { data, error } = await supabase
        .from('ai_images_creator_credits')
        .select('credits, created_at')
        .eq('user_id', userId)
        .single();

      if (error) {
        // 如果是 "PGRST116" 错误（没有找到记录），直接创建记录
        if (error.code === 'PGRST116') {
          // 使用 upsert 操作，避免重复键错误
          const { data: insertData, error: insertError } = await supabase
            .from('ai_images_creator_credits')
            .upsert({ user_id: userId, credits: 5 }, { onConflict: 'user_id' })
            .select()
            .single();
          
          if (insertError) {
            // 如果创建失败，使用本地存储
            setPoints(5);
            localStorage.setItem(`user_credits_${userId}`, '5');
          } else {
            setPoints(insertData.credits);
            localStorage.setItem(`user_credits_${userId}`, insertData.credits.toString());
          }
        } else {
          // 其他错误，使用本地存储
          const localCredits = localStorage.getItem(`user_credits_${userId}`);
          if (localCredits) {
            setPoints(parseInt(localCredits));
          } else {
            setPoints(5);
            localStorage.setItem(`user_credits_${userId}`, '5');
          }
        }
        
      } else {
        setPoints(data.credits);
        // 同步到本地存储
        localStorage.setItem(`user_credits_${userId}`, data.credits.toString());
      }
    } catch (err) {
      // 发生异常时从本地存储加载或设置默认值
      const localCredits = localStorage.getItem(`user_credits_${userId}`);
      if (localCredits) {
        setPoints(parseInt(localCredits));
      } else {
        setPoints(5);
        localStorage.setItem(`user_credits_${userId}`, '5');
      }
    }
  };

  const updateUserCredits = async (userId: string, creditChange: number) => {
    const supabase = createClient();
    
    try {
      // 更新本地存储
      const currentCredits = points;
      const newCredits = currentCredits + creditChange;
      setPoints(newCredits);
      localStorage.setItem(`user_credits_${userId}`, newCredits.toString());
      
      // 尝试更新数据库（后台进行）
      const { error } = await supabase
        .from('ai_images_creator_credits')
        .update({ 
          credits: newCredits,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) {
        console.error('更新数据库中的用户点数失败:', error);
        // 如果数据库更新失败，尝试插入新记录
        const { error: insertError } = await supabase
          .from('ai_images_creator_credits')
          .insert({ user_id: userId, credits: newCredits });
        
        if (insertError) {
          console.error('插入用户点数记录失败:', insertError);
        } else {
          console.log('成功插入用户点数记录');
        }
      } else {
        console.log('成功更新数据库中的用户点数');
      }
    } catch (err) {
      console.error('更新用户点数时发生异常:', err);
    }
  };

  const loadUserImages = () => {
    // 从 localStorage 加载用户图片（实际应该从数据库获取）
    const savedImages = localStorage.getItem('userImages');
    if (savedImages) {
      const parsedImages = JSON.parse(savedImages);
      // 将字符串日期转换回 Date 对象
      const imagesWithDates = parsedImages.map((image: any) => ({
        ...image,
        createdAt: new Date(image.createdAt)
      }));
      setUserImages(imagesWithDates);
    }
  };

  const saveUserImages = (images: GeneratedImage[]) => {
    setUserImages(images);
    localStorage.setItem('userImages', JSON.stringify(images));
  };

  // 创建图片生成任务
  const createImageTask = async (prompt: string) => {
    const response = await fetch('/api/generate-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: prompt,
        model: "wan2.2-t2i-flash",
        n: 1,
        size: "1024*1024"
      }),
    });

    if (!response.ok) {
      throw new Error('创建任务失败');
    }

    const data = await response.json();
    return data.task_id;
  };

  // 查询任务结果
  const queryTaskResult = async (taskId: string) => {
    const response = await fetch(`/api/query-task/${taskId}`);
    
    if (!response.ok) {
      throw new Error('查询任务失败');
    }

    const data = await response.json();
    return data;
  };

  // 生成图片
  const generateImages = async () => {
    if (!prompt.trim()) {
      alert('请输入提示词');
      return;
    }

    if (points < 1) {
      alert('点数不足，请充值');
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
      const taskId = await createImageTask(prompt);
      
      // 轮询查询结果
      const pollResult = async () => {
        try {
          const result = await queryTaskResult(taskId);
          
          if (result.output.task_status === 'SUCCEEDED') {
            // 生成成功，更新图片（只取第一张）
            const generatedImage: GeneratedImage = {
              id: `generated-${Date.now()}`,
              prompt: result.output.results[0].orig_prompt,
              imageUrl: result.output.results[0].url,
              aspectRatio: "1:1",
              createdAt: new Date(),
              taskId: taskId
            };

            // 移除占位图片，添加生成的图片
            const finalImages = [generatedImage, ...userImages];
            saveUserImages(finalImages);
            
            // 扣除点数（每次只扣1点）
            await updateUserCredits(user.id, -1);
            
            setIsGenerating(false);
          } else if (result.output.task_status === 'FAILED') {
            // 生成失败，移除占位图片
            const finalImages = userImages;
            saveUserImages(finalImages);
            setIsGenerating(false);
            alert('图片生成失败，请重试');
          } else {
            // 继续轮询
            setTimeout(pollResult, 3000);
          }
        } catch (error) {
          console.error('查询任务失败:', error);
          // 移除占位图片
          const finalImages = userImages;
          saveUserImages(finalImages);
          setIsGenerating(false);
          alert('查询任务失败，请重试');
        }
      };

      // 开始轮询
      setTimeout(pollResult, 3000);
      
    } catch (error) {
      console.error('生成图片失败:', error);
      setIsGenerating(false);
      alert('生成图片失败，请重试');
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
          <Button variant="outline" size="sm">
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
    </div>
  );
}
