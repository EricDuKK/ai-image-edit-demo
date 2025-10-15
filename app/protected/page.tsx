import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ImageIcon, Plus, Filter, Grid, User } from "lucide-react";

export default async function ProtectedPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) {
    redirect("/auth/login");
  }

  // 模拟用户图片数据（实际应该从数据库获取）
  const userImages = [
    {
      id: 1,
      prompt: "男生在操场奔跑，春天有柳树，卡通形象，初春3d卡通形象",
      imageUrl: "/images/feat_01.gif",
      aspectRatio: "4:3",
      createdAt: new Date()
    },
    {
      id: 2,
      prompt: "Boys running on the playground, there are willow trees in spring, cartoon image, early spring",
      imageUrl: "/images/feat_02.gif",
      aspectRatio: "4:3",
      createdAt: new Date()
    },
    {
      id: 3,
      prompt: "Black background web image hosting interface, top area filled with colorful thumbnail grid",
      imageUrl: "/images/feat_03.gif",
      aspectRatio: "3:4",
      createdAt: new Date()
    },
    {
      id: 4,
      prompt: "Modern UI design aesthetic, high-definition rendering, clean interface",
      imageUrl: "/images/feat_01.gif",
      aspectRatio: "4:3",
      createdAt: new Date()
    }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      {/* 顶部输入区域 */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex-1 relative">
          <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder="你想要想象什么？"
            className="pl-12 pr-4 py-3 text-lg"
          />
        </div>
        <Button className="px-6 py-3 text-lg font-medium">
          生成图片
        </Button>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-lg">
            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            <span className="text-sm font-medium">5</span>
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
        {/* 今天 */}
        <div>
          <h2 className="text-2xl font-bold mb-6">今天</h2>
          {userImages.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {userImages.map((image) => (
                <Card key={image.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="aspect-square relative">
                      <img
                        src={image.imageUrl}
                        alt={image.prompt}
                        className="w-full h-full object-cover"
                      />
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
                          {image.createdAt.toLocaleTimeString('zh-CN', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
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
                <Button className="px-6 py-3 text-lg font-medium">
                  <Plus className="w-4 h-4 mr-2" />
                  生成图片
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* 昨天 */}
        <div>
          <h2 className="text-2xl font-bold mb-6">昨天</h2>
          <Card className="border-dashed border-2 border-gray-300 dark:border-gray-600">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-3">
                <ImageIcon className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-gray-500 text-center">
                昨天还没有生成图片
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
