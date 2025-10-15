import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Palette, Zap, Shield, Globe } from "lucide-react";

export default function About() {
  return (
    <main className="min-h-screen pt-20">
      <div className="container mx-auto px-4 py-20">
        {/* Hero Section */}
        <div className="text-center mb-20">
          <Badge variant="outline" className="mb-4">关于我们</Badge>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            AI 文生图
            <span className="text-muted-foreground"> 的无限可能</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            我们致力于让每个人都能轻松创造令人惊叹的视觉内容。通过先进的 AI 技术，
            将您的文字想法转化为精美的图像作品。
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Palette className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">创意无限</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                从抽象艺术到写实摄影，AI 助您实现任何创意想法
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">极速生成</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                几秒钟内生成高质量图像，让创作过程更加高效
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">安全可靠</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                企业级安全保障，保护您的创作内容和隐私
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Globe className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">全球服务</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                24/7 全球服务，随时随地享受 AI 创作体验
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Technology Stack */}
        <div className="text-center mb-20">
          <h2 className="text-3xl font-bold mb-8">技术实力</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-primary mb-2">Next.js 14</div>
                <div className="text-sm text-muted-foreground">现代化框架</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-primary mb-2">TypeScript</div>
                <div className="text-sm text-muted-foreground">类型安全</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-primary mb-2">AI 引擎</div>
                <div className="text-sm text-muted-foreground">先进算法</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <div className="text-2xl font-bold text-primary mb-2">云端服务</div>
                <div className="text-sm text-muted-foreground">高可用性</div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-4">准备开始创作了吗？</h2>
          <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">
            加入我们的创作社区，体验 AI 文生图的强大功能，让您的创意想法变成现实。
          </p>
          <Button size="lg" className="gap-2">
            立即开始创作
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </main>
  );
}