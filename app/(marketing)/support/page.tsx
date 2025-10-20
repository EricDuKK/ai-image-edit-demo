import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageSquare, Mail, Phone, Clock, HelpCircle, Send } from "lucide-react";

export default function Support() {
  return (
    <main className="min-h-screen pt-20">
      <div className="container mx-auto px-4 py-20">
        {/* Hero Section */}
        <div className="text-center mb-20">
          <Badge variant="outline" className="mb-4">技术支持</Badge>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            我们随时为您
            <span className="text-muted-foreground"> 提供帮助</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            遇到问题？别担心！我们的专业团队随时准备为您解决任何技术问题，
            让您的 AI 创作之旅更加顺畅。
          </p>
        </div>

        {/* Contact Methods */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">在线客服</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-4">
                实时在线支持，快速响应您的问题
              </CardDescription>
              <Button className="w-full">开始对话</Button>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">邮件支持</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-4">
                发送邮件至 support@aiart.com
              </CardDescription>
              <Button variant="outline" className="w-full">发送邮件</Button>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Phone className="w-6 h-6 text-primary" />
              </div>
              <CardTitle className="text-lg">电话支持</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-4">
                400-888-9999（工作日 9:00-18:00）
              </CardDescription>
              <Button variant="outline" className="w-full">拨打电话</Button>
            </CardContent>
          </Card>
        </div>

        {/* FAQ Section */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">常见问题</h2>
            <p className="text-muted-foreground">快速找到您需要的答案</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-primary" />
                  如何开始使用 AI 文生图？
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  注册账号后，在输入框中描述您想要的图像，点击生成按钮即可。建议使用详细、具体的描述词来获得更好的效果。
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-primary" />
                  生成的图像可以商用吗？
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  是的，您拥有生成图像的完整使用权，可以用于商业用途。我们建议在使用前仔细阅读我们的使用条款。
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-primary" />
                  如何提高图像质量？
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  使用更详细的描述词，包括风格、色彩、构图等细节。避免使用模糊或矛盾的描述，可以尝试不同的关键词组合。
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-primary" />
                  忘记密码怎么办？
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  在登录页面点击&ldquo;忘记密码&rdquo;链接，输入您的邮箱地址，我们会发送重置密码的链接到您的邮箱。
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Contact Form */}
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">联系我们</CardTitle>
              <CardDescription>
                填写下面的表单，我们会尽快回复您的问题
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">姓名</Label>
                  <Input id="name" placeholder="请输入您的姓名" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱</Label>
                  <Input id="email" type="email" placeholder="请输入您的邮箱" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">主题</Label>
                <Input id="subject" placeholder="请简要描述您的问题" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="message">详细描述</Label>
                <textarea
                  id="message"
                  className="w-full min-h-[120px] px-3 py-2 border border-input rounded-md resize-none"
                  placeholder="请详细描述您遇到的问题..."
                />
              </div>
              <Button className="w-full gap-2">
                <Send className="w-4 h-4" />
                发送消息
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Service Hours */}
        <div className="text-center mt-20">
          <div className="inline-flex items-center gap-2 text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>服务时间：周一至周五 9:00-18:00，周六日 10:00-17:00</span>
          </div>
        </div>
      </div>
    </main>
  );
}