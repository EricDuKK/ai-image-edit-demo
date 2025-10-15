export default function Support() {
  return (
    <main className="min-h-screen flex flex-col items-center pt-20">
      <div className="flex-1 w-full flex flex-col gap-20 items-center">
        <div className="flex-1 flex flex-col gap-20 max-w-5xl p-5">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-6">技术支持</h1>
            <p className="text-lg text-neutral-600 dark:text-neutral-300 max-w-2xl mx-auto">
              如果您在使用过程中遇到任何问题，我们很乐意为您提供帮助。
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 border border-neutral-200 dark:border-neutral-700 rounded-lg">
              <h2 className="text-xl font-semibold mb-4">常见问题</h2>
              <div className="space-y-4 text-neutral-600 dark:text-neutral-300">
                <div>
                  <h3 className="font-medium mb-2">如何重置密码？</h3>
                  <p className="text-sm">您可以在登录页面点击"忘记密码"链接来重置密码。</p>
                </div>
                <div>
                  <h3 className="font-medium mb-2">如何联系客服？</h3>
                  <p className="text-sm">请发送邮件至 support@example.com 或使用在线聊天功能。</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 border border-neutral-200 dark:border-neutral-700 rounded-lg">
              <h2 className="text-xl font-semibold mb-4">联系方式</h2>
              <div className="space-y-3 text-neutral-600 dark:text-neutral-300">
                <div>
                  <span className="font-medium">邮箱：</span>
                  <span>support@example.com</span>
                </div>
                <div>
                  <span className="font-medium">电话：</span>
                  <span>+86 400-123-4567</span>
                </div>
                <div>
                  <span className="font-medium">工作时间：</span>
                  <span>周一至周五 9:00-18:00</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4">需要更多帮助？</h2>
            <p className="text-neutral-600 dark:text-neutral-300 mb-6">
              我们的技术团队随时准备为您提供专业的技术支持服务。
            </p>
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors">
              联系客服
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}