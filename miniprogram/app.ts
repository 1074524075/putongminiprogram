// app.ts
App<IAppOption>({
  globalData: {
    /** Putong 项目 ID，对接 GraphQL 时使用 */
    putongProjectExId: '5bRlXJnXkge',
  },
  onLaunch() {
    try {
      const cloudEnv = wx.getStorageSync('putongCloudEnvId')
      if (wx.cloud) {
        wx.cloud.init({
          env: typeof cloudEnv === 'string' && cloudEnv.trim() ? cloudEnv.trim() : undefined,
          traceUser: true,
        })
      }
    } catch (_) {
      // ignore cloud init fallback
    }

    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 登录
    wx.login({
      success: res => {
        console.log(res.code)
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      },
    })
  },
})
