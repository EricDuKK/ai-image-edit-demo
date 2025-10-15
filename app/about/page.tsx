export default function About() {
  return (
    <main className="min-h-screen flex flex-col items-center pt-20">
      <div className="flex-1 w-full flex flex-col gap-20 items-center">
        <div className="flex-1 flex flex-col gap-20 max-w-5xl p-5">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-6">关于我们</h1>
            <p className="text-lg text-neutral-600 dark:text-neutral-300 max-w-2xl mx-auto">
              这是一个基于 Next.js 和 Supabase 构建的现代化应用，提供完整的用户认证和数据库功能。
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 border border-neutral-200 dark:border-neutral-700 rounded-lg">
              <h2 className="text-xl font-semibold mb-4">技术栈</h2>
              <ul className="space-y-2 text-neutral-600 dark:text-neutral-300">
                <li>• Next.js 14</li>
                <li>• TypeScript</li>
                <li>• Supabase</li>
                <li>• Tailwind CSS</li>
              </ul>
            </div>
            
            <div className="p-6 border border-neutral-200 dark:border-neutral-700 rounded-lg">
              <h2 className="text-xl font-semibold mb-4">功能特性</h2>
              <ul className="space-y-2 text-neutral-600 dark:text-neutral-300">
                <li>• 用户认证</li>
                <li>• 数据库集成</li>
                <li>• 响应式设计</li>
                <li>• 深色模式</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}