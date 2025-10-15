import { MoveRight, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function Hero() {
  return (
    <div className="w-full py-20 lg:py-40">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 gap-0 items-center md:grid-cols-2">
          <div className="flex gap-4 flex-col">
            <div>
              <Badge variant="outline">AI 文生图已上线！</Badge>
            </div>
            <div className="flex gap-4 flex-col">
              <h1 className="text-5xl md:text-7xl max-w-lg tracking-tighter text-left font-regular">
                用文字创造无限可能
              </h1>
              <p className="text-xl leading-relaxed tracking-tight text-muted-foreground max-w-md text-left">
                只需输入您的想法，我们的 AI 就能为您生成高质量、创意十足的图像。
                无论是商业设计、艺术创作还是个人项目，让 AI 成为您的创意伙伴。
              </p>
            </div>
            <div className="flex flex-row gap-4">
              <Button size="lg" className="gap-4" variant="outline" asChild>
                <a href="/sign-in">立即体验 <PhoneCall className="w-4 h-4" /></a>
              </Button>
              <Button size="lg" className="gap-4" asChild>
                <a href="/sign-in">开始创作 <MoveRight className="w-4 h-4" /></a>
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-muted rounded-md aspect-square overflow-hidden">
              <img 
                src="/images/feat_01.gif" 
                alt="AI 生成图像示例 1" 
                className="w-full h-full object-fill" 
              />
            </div>
            <div className="bg-muted rounded-md row-span-2 overflow-hidden">
              <img 
                src="/images/feat_03.gif" 
                alt="AI 生成图像示例 2" 
                className="w-full h-full object-fill" 
              />
            </div>
            <div className="bg-muted rounded-md aspect-square overflow-hidden">
              <img 
                src="/images/feat_02.gif" 
                alt="AI 生成图像示例 3" 
                className="w-full h-full object-fill" 
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { Hero };