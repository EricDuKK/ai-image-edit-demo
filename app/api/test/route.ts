import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  try {
    // 检查环境变量
    const envCheck = {
      NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    };

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ 
        error: '环境变量配置错误',
        envCheck 
      }, { status: 500 });
    }

    // 测试数据库连接
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 测试查询用户表
    const { data: usersData, error: usersError } = await supabaseAdmin
      .from('auth.users')
      .select('id, email')
      .limit(1);

    // 测试查询点数表
    const { data: creditsData, error: creditsError } = await supabaseAdmin
      .from('ai_images_creator_credits')
      .select('*')
      .limit(1);

    return NextResponse.json({
      success: true,
      envCheck,
      databaseTest: {
        usersTable: {
          success: !usersError,
          error: usersError?.message,
          count: usersData?.length || 0
        },
        creditsTable: {
          success: !creditsError,
          error: creditsError?.message,
          count: creditsData?.length || 0
        }
      }
    });

  } catch (error) {
    return NextResponse.json({ 
      error: '服务器错误',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}