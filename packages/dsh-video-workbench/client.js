window.__ModuleLoader__.load({
  id: 'dsh-video-workbench',
  factory: require => {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'video-workbench'
    const SIDEBAR_ID = 'dsh-video-workbench'
    const API = '/api/video-workbench'
    const CSS_ID = 'dsh-video-workbench-style'
    const DAY_OPTIONS = [1, 3, 7, 14, 30]
    const BROWSERS = ['none', 'chrome', 'edge', 'safari', 'firefox']
    const EMPTY = { ready: false, data: null, error: null }

    const COPY = {
      zh: {
        title: '视频工作台',
        description: '按关键词盯 B 站近期视频，按增速与播放/粉丝比挑选题，读字幕摘要，下载到素材库并剪辑。',
        'sidebar.opening': '正在打开视频工作台…',
        nav: '工作台导航', 'tab.topics': '选题', 'tab.board': '找原片', 'tab.library': '素材', 'tab.studio': '剪辑', 'tab.publish': '发布', inProgress: '进行中',
        pubEmptyTitle: '还没有可以发布的片子',
        pubEmptyText: '从「选题」挑一条开做，走过看板、素材、剪辑，成片出来就到这里生成标题、封面和发布包。',
        pubPick: '从选题开始',
        pubAgain: '再来一条',
        pubDone: '已发布',
        pubDoneEmpty: '还没有发出去过。回填链接后，片子会留在这里。',
        pubSub: '成片出来就到这里：生成双语标题、封面和标签，填回链接就完成发布。',
        pubReadyBody: '待发布',
        pubDoneBody: '已发布',
        pubCutting: '还在剪，剪完再来',
        run: '扫描', running: '扫描中', stop: '停止', all: '全部监控', refresh: '刷新',
        addWatch: '新建监控', editWatch: '编辑监控', settings: '设置',
        keywords: '关键词', minPlay: '最低播放', maxFans: '粉丝上限', days: '时间范围', tags: '必须包含标签',
        exclude: '排除词', pages: '搜索页数', name: '名称', save: '保存', cancel: '取消', close: '关闭',
        'watch.basic': '基础', 'watch.content': '内容表现', 'watch.audience': '受众与时效',
        minEngagement: '最低互动率', minFavoriteRate: '最低收藏率', minPlayFan: '最低播放/粉丝',
        minDuration: '最短时长', maxDuration: '最长时长', shape: '视频形态', minFans: '粉丝下限',
        excludeOrg: '排除机构号', maxAgeHours: '发布后最长', seenMode: '已看过的视频',
        fansRange: '粉丝数', fansMin: '下限', fansMax: '上限', switchOn: '开启', switchOff: '关闭',
        'shape.any': '不限', 'shape.original': '原创', 'shape.repost': '转载',
        'seen.skip': '跳过', 'seen.show': '仍显示', unitSeconds: '秒', unitHours: '小时', unitPercent: '%', unitTimes: '次',
        delete: '删除', confirmDelete: '删除这个监控及其记录？',
        empty: '还没有监控。新建一个关键词，今天就能看到结果。',
        emptyBoard: '这个监控还没有匹配的视频。先扫描一次，或放宽播放和粉丝条件。',
        noFilterMatch: '没有符合筛选的视频。', clearFilter: '清除筛选',
        search: '搜索标题、UP 或标签', sort: '排序', sortHeat: '按热度', sortVelocity: '按增速', sortRatio: '按播放/粉丝', sortPlay: '按播放量', sortNew: '按最新',
        onlyFresh: '仅本次新增', selected: '已选 {count} 个', download: '下载', summarize: '总结内容',
        summaryPending: '正在读…', summaryAsr: '正在转写…', summaryEmpty: '总结', summaryFailed: '总结失败，重试', viewSummary: '看总结',
        fans: '{count} 粉丝', fansShort: '{count} 粉', fansUnknown: '粉丝未知', play: '{count} 播放', ratio: '播放/粉丝 {value}×',
        ratioLabel: '播放/粉丝', ratioHot: '低粉爆款', freshLabel: '新增', returning: '重复出现', topRatio: '最高倍数', monitors: '监控',
        velocity: '{value}/时', velocityAverage: '均 {value}/时', velocityObserved: '近 {hours} 小时实测', velocityLifetime: '发布以来平均',
        measured: '实测', average: '均', minutes: '{n} 分钟', hoursShort: '{n} 小时', sincePublish: '发布以来',
        heat: '热度', heatScore: '热度分', heatRatio: '倍数', heatVelocity: '增速', heatEngagement: '互动', heatFavorite: '收藏',
        rank: '排名 {n}', rankUp: '+{n}', rankDown: '-{n}', avgEngagement: '平均互动', maxVelocity: '最高增速',
        growth: '24h +{value}', engagement: '互动 {value}%', tagMode: '标签匹配', tagAny: '任一', tagAll: '全部', tags_label: '高频标签',
        tagInclude: '只看', tagExclude: '排除', viewVideos: '视频', viewCreators: 'UP 主', view: '视图', creatorHits: '{count} 条',
        creatorBest: '最高 {value}×', creatorVideos: '看视频', openSpace: '打开空间', creatorFilter: 'UP：{name}',
        basisSubtitle: '字幕', basisAsr: '语音转写', basisMetadata: '元数据', basisComments: '标题 + 热评', basisFrames: '画面', basisLabel: '依据 · {basis}',
        'missing.LOGIN_REQUIRED': '登录后可读字幕', 'missing.SUBTITLE_MISMATCH': 'AI 字幕与视频不符，已忽略',
        'missing.NO_SUBTITLE': '没有字幕', 'missing.SUBTITLE_FAILED': '字幕读取失败',
        'asr.done': '已用本地语音转写', 'asr.NO_LOCAL_FILE': '下载后可转写台词', 'asr.ASR_UNAVAILABLE': '语音转写未就绪',
        'asr.ASR_TIMEOUT': '语音转写超时', 'asr.ASR_EMPTY': '没有识别到台词', 'asr.ASR_FAILED': '语音转写失败',
        visual: '画面', official: 'B 站 AI 总结', asrMissing: '语音转写未就绪', asrMissingHint: '安装 whisper-cli 与 ggml 模型后，无字幕的已下载视频按台词总结',
        sourceAccount: '账号 {name}', sourceGuest: '访客', sourcePage: '搜索页', needVerify: '需要登录或验证',
        accounts: '账号', signIn: '登录', addAccount: '扫码添加', scanHint: '用 B 站 App 扫码', scanned: '已扫码，请在手机上确认',
        qrExpired: '二维码已过期', refreshQr: '刷新二维码', setActive: '设为当前', current: '当前', check: '检测', remove: '移除',
        confirmRemove: '移除这个账号？本机保存的登录信息会被删除。', statusOk: '有效', statusExpired: '已失效', comingSoon: '暂未支持',
        'platform.bilibili': 'B 站', 'platform.douyin': '抖音', 'platform.xiaohongshu': '小红书', vip: '大会员', signedIn: '已登录 {name}',
        platforms: '平台', accountCount: '{count} 账号', accountCountOne: '{count} 账号',
        pageFallback: '未登录时，接口要求验证就改读搜索页', partialVerify: '部分结果：B 站要求验证',
        cancelDownload: '取消', retry: '重试', reveal: '在文件夹中显示', revealFinder: '在 Finder 中显示', clearDone: '清除已完成',
        recutStart: '开始剪辑', recutEffects: '效果',
        planLabel: '方案', planNew: '新建方案', planUntitled: '未命名方案', planRename: '重命名', planDuplicate: '复制',
        planDelete: '删除方案', planConfirmDelete: '删除这个方案？成片文件不会被删掉。', planNamePlaceholder: '方案名称',
        planDraft: '草稿', planRendered: '已渲染', planDirty: '有未渲染的改动', planLatest: '已是最新',
        planRender: '渲染', planRenderChanges: '渲染改动', planChanged: '已改动',
        planFromBreakdown: '套成剪辑方案', planPickSource: '选一条原片', planPickEmpty: '还没有下载好的原片。',
        planCreated: '已建方案', planDeleted: '方案已删除', planFailed: '方案没保存成功，请重试。', planSaveFailed: '方案保存失败',
        planEmpty: '还没有方案，改一项就能渲染。',
        'effect.clean': '去静音', 'effect.jump': '跳切', 'effect.decimate': '抽帧', 'effect.sweep': '扫光',
        'effect.clean.conflict': '与跳切互斥', 'effect.jump.conflict': '与去静音互斥',
        'param.threshold': '阈值', 'param.minSilence': '最短静音', 'param.padding': '留白',
        'param.every': '间隔', 'param.drop': '删减', 'param.fps': '帧率',
        'param.period': '周期', 'param.intensity': '强度', 'param.slope': '斜率', 'param.warmth': '暖度',
        'fxHint.clean': '低于 -{threshold}dB 且 ≥ {minSilence}s 剪掉', 'fxHint.jump': '每 {every}s 删 {drop}s',
        'fxHint.decimate': '降到 {fps} fps', 'fxHint.sweep': '每 {period}s 一道暖光',
        'recut.range': '需在 {min}–{max} 之间', 'recut.integer': '需为整数', 'recut.dropBelow': '需小于间隔',
        'recut.summary': '输出：{effects}', 'recut.none': '未选效果',
        renderClear: '清除已完成', renderQueuedToast: '已加入剪辑队列', downloadQueuedToast: '已加入下载 {count} 个',
        renderQueued: '排队', renderRunning: '处理中', renderDone: '完成', renderFailed: '失败', renderCancelled: '已取消',
        dir: '下载位置', chooseDir: '选择文件夹', time: '时间', browser: '浏览器 Cookie',
        scanSchedule: '自动扫描（本监控）', scanScheduleHint: '每个监控单独设定；可选每天定时或按间隔扫描，关闭则只手动扫描。',
        scheduleDaily: '每天定时', scheduleInterval: '按间隔', scanInterval: '扫描间隔', scanMode: '扫描方式',
        everyMinutes: '每 {n} 分钟', everyHours: '每 {n} 小时',
        scheduleInline: '扫描时间在监控里设',
        browserNone: '不使用', tools: '依赖', toolsOk: 'yt-dlp 与 ffmpeg 已就绪', toolsMissing: '缺少 {name}',
        lastRun: '上次扫描 {time}', never: '还没扫描过', freshBadge: '新增 {count}',
        partial: '部分结果：平台限流', partialStats: '部分指标未补全', partialRank: '排行榜未取到', failed: '失败：{code}', cancelled: '已取消',
        pageCoverage: '接口风控，已改用搜索页：结果是按相关度取的，播放量只在本地筛选排序',
        runningWatch: '正在扫描「{name}」· {phase}', queuedWatches: '排队 {count} 个',
        runningDownloads: '下载 {count} 个进行中', runningRenders: '剪辑 {count} 个进行中', scanProgress: '扫描进度',
        openBilibili: '在 B 站打开', points: '看点', angle: '可借鉴角度',
        language: '语言', saveFailed: '没有保存成功，请重试。', loadFailed: '读取看板失败。',
        kwPlaceholder: '用逗号或换行分隔，例如：AI 视频, AI 短片', tagPlaceholder: '用逗号分隔',
        days7: '{n} 天', videos: '{count} 个视频', matched: '命中', candidate: '候选', searched: '搜索',
        funnel: '搜索 {searched} → 候选 {candidates} → 命中 {matched}',
        ruleMinPlay: '播放 ≥ {value}', ruleMaxFans: '粉丝 ≤ {value}',
        copied: '已复制', copyLink: '复制链接', summarizeSelected: '总结已选', clearSelection: '取消选择', pick: '选择 {title}',
        scheduledOn: '每天 {time} 自动扫描', scheduleOff: '自动扫描已关闭',
        detail: '视频详情', sheetResize: '调整详情宽度', sheetResizeHint: '拖拽调整宽度，双击复位',
        playInline: '播放', stopPlay: '退出播放', localSource: '本地原片', embedded: '内嵌播放',
        metricPlay: '播放', metricAverage: '平均增速', metricObserved: '实测增速', perHour: '/时',
        'stat.like': '点赞', 'stat.favorite': '收藏', 'stat.comment': '评论', 'stat.danmaku': '弹幕',
        'stat.coin': '投币', 'stat.share': '分享',
        publishedDays: '发布 {n} 天', publishedHours: '发布 {n} 小时',
        content: '内容', noSummary: '还没有总结', downloadToLibrary: '下载到素材', downloadingPct: '下载中 {value}%',
        downloaded: '已下载', toStudio: '去剪辑',
        libSub: '{sources} 个原片 · {renders} 个成片', libSubOneRender: '{sources} 个原片 · {renders} 个成片', libSearch: '搜索素材', libKind: '素材类型',
        libAll: '全部', libSources: '原片', libRenders: '成片', toBoard: '去看板挑选',
        groupActive: '进行中', groupDone: '素材', localAssets: '本地素材', usage: '占用', recent: '最近', openStudio: '打开剪辑台',
        libEmpty: '还没有素材', libEmptyText: '在看板里挑中视频点「下载」，原片和剪出来的成片都会归到这里。', libNoMatch: '没有匹配的素材',
        waiting: '等待', needRetry: '需重试', statusDownloading: '下载中', statusQueued: '排队中', downloadInterrupted: '下载被中断，可以重试',
        clearRecords: '清除记录', confirmClearDownloads: '清除下载记录？本地文件不会删除，已完成的原片会从素材里移除。',
        confirmClearRenders: '清除剪辑记录？成片文件不会删除。', libraryFailed: '读取素材失败，先显示本机记录。',
        libSelect: '选择', libSelectDone: '取消', libSelected: '已选 {count}', libSelectAll: '全选', libSelectNone: '全不选',
        libDelete: '删除', libDeleteFiles: '同时删除本地文件', libDeleteFilesHint: '默认只删记录，文件保留',
        confirmDeleteAssets: '删除 {count} 个素材记录？本地文件会保留。',
        confirmDeleteAssetsFiles: '删除 {count} 个素材并删除本地文件？此操作不可撤销。',
        confirmDeleteAssetsCascade: '原片被删会连带移除它剪出的成片。',
        libDeleted: '已删除 {count} 个素材', libDeletedSkipped: '已删除 {count} 个素材，跳过 {skipped} 项（进行中的任务不能删）',
        libDeletedKept: '{count} 个文件不在素材目录内，已保留',
        player: '播放素材', playFailed: '这个文件播不了，可以在文件夹中打开。', finishedAt: '完成于 {time}',
        noSources: '先下载一条原片', noSourcesText: '剪辑只处理已下载到本地的视频。看板里点「下载」，完成后回到这里。',
        compare: '对比', compareBefore: '原片', compareAfter: '剪辑后', stampRender: '成片', stampPreview: '预览',
        timeline: '时间轴', keep: '保留', jumpRemoved: '跳切删除 {count} 段', silenceFound: '静音 {count} 段', analyzing: '正在检测静音…',
        trimIn: '入点', trimOut: '出点',
        'error.TRIM_INVALID': '入点与出点至少相差 1 秒。',
        analyzeFailed: '静音检测失败', queue: '剪辑队列', queueCounts: '{active} 进行中 · {done} 完成', queueEmpty: '还没有剪辑任务',
        sourceMissing: '文件不在了',
        'error.NETWORK': '连不上工作台服务，请确认插件已启用。',
        'error.WATCH_KEYWORDS_REQUIRED': '至少填一个关键词。',
        'error.WATCH_CHANNEL_REQUIRED': '先查找并选中一个 UP 主。',
        'error.WATCH_INVALID': '检查一下数字和名称。',
        'error.BILIBILI_RATE_LIMITED': 'B 站限流了，过一会儿再试。',
        topicsEmpty: '还没有选题',
        topicsEmptyText: '先在看板里挑几条视频，再按需求挑一个方向生成选题。',
        topicsSub: '样本 {videos} 条视频 · 需求评论 {comments} 条 · 生成于 {time}',
        topicsNoTime: '样本 {videos} 条视频 · 需求评论 {comments} 条 · 还没生成',
        tcEmptyLead: '先在上面的「我想做」里写一句方向，比如 {hint}；四路来源会去 X / YouTube / TikTok / Reddit 找同题内容。',
        tcDirectionExamples: '农村赶集、乡村生活、赶集小吃',
        tcHeroTitle: '不知道做什么？先定个方向，再挑一条开做',
        tcHeroText: '写一句你想做的内容，四路免费来源会把同题爆款聚成榜。选中一条点「开做这条」，它会变成一部片子，带着监控、素材和剪辑一路走到底。',
        tcStep1: '定方向',
        tcStep2: '看榜',
        tcStep3: '开做这条',
        tcDirectionLabel: '我想做',
        tcDirectionEmpty: '比如：农村赶集、乡村生活、赶集小吃',
        tcBriefMore: '加对标账号（可选）',
        tcBriefLess: '收起对标账号',
        tcBriefNote: '填了就看对标账号在发什么，不填也会按定位搜。',
        tcScanHint: '约 {calls} 次请求 · 免费额度',
        tcBoardHint: '榜上的热搜词来自 X / YouTube / TikTok / Reddit。',
        tcListHead: '题目',
        tcListHeadHeat: '热度',
        tcListHeadDo: '开做',
        tcTake: '开做',
        tcPickHint: '点一条看理由，或直接开做',
        tcShowLegacy: '想从 B 站看板生成？',
        tcLegacyHint: '另一条路：先在看板挑样片，再让模型按评论区需求出选题。',
        focusPlaceholder: '想做的方向，可留空（最多 200 字）',
        draftTopics: '生成选题',
        drafting: '生成中…',
        draftFailed: '这次没有生成出来，可以再试一次。',
        draftNoModel: '先在 DSH 里设置默认模型，再生成选题。',
        exportTopics: '导出',
        exportDone: '已导出选题',
        demandTitle: '观众需求',
        demandSample: '{videos} 条视频 · {comments} 条评论',
        demandEmpty: '这批视频还没有可用的评论需求。',
        demandQuestion: '提问',
        demandComplaint: '抱怨',
        demandRequest: '请求',
        demandMore: '求更多',
        demandOther: '其他',
        watchKind: '监控类型',
        kindKeyword: '关键词',
        kindChannel: 'UP 主',
        channelPlaceholder: '输入 UP 主名字',
        channelFind: '查找',
        channelMissing: '没有找到这个 UP 主。',
        channelFound: '@{name} · {fans} 粉丝',
        channelChange: '重选',
        channelPages: '投稿页数',
        budget: '本次预计 {requests} 次请求 · 约 {minutes} 分钟',
        topicEvidence: '依据',
        topicFormat: '形式',
        tcTitle: '选题中心',
        tcSnapshotAt: '快照 {time} · 15 分钟内直接复用',
        tcNoSnapshot: '还没有快照，扫一次就能填满',
        tcPillLive: '已就绪', tcPillEmpty: '未扫描', tcBgScanning: '后台扫描中…',
        tcScan: '出选题', tcScanOnce: '扫描一次', tcScanning: '扫描中…', tcRefresh: '刷新',
        tcLoadFailed: '选题中心没有加载出来，可以再试一次。',
        'error.TOPIC_QUERY_REQUIRED': '先写一句我的定位或主题，再出选题。',
        'error.TOPIC_CENTER_FAILED': '这次没有扫成，过一会儿再试。',
        'error.BREAKDOWN_UNSUPPORTED': '这个链接没有可拆的原片。',
        'error.BREAKDOWN_BLOCKED': '平台拦住了原片，这次没拆成，可以重试。',
        'error.BREAKDOWN_TIMEOUT': '拆解超时了，再试一次。',
        'error.BREAKDOWN_INVALID': '模型这次没给出可用的拆解，再试一次。',
        'error.BREAKDOWN_FAILED': '这条没拆成，可以重试。',
        'error.BREAKDOWN_CANCELLED': '拆解已取消。',
        tcLaneLabel: '来源',
        tcLaneSettings: '来源设置',
        tcLaneOff: '已关闭', tcLaneNeedKey: '需要 Key',
        tcLaneTimeoutShort: '超时', tcLaneQuotaShort: '额度用完', tcLaneFailedShort: '失败',
        tcLaneKeepOne: '至少保留一个来源',
        tcLaneSettingsHint: '这里只改设置，下次扫描才生效。',
        tcLaneVolume: '本路合计 {n} {unit}',
        tcStatusOff: '未扫描',
        tcConfigure: '去配置', tcNeedKeyHint: '配好 Key 就能拉数据',
        tcItems: '{n} 条', tcPlay: '播放', tcTopEmpty: '还没有抓到内容',
        tcLaneTimeout: '这一路超时了，再刷一次试试',
        tcLaneQuota: '免费额度用完了，等一小时再刷',
        tcLaneFailed: '这一路这次没拉到，不影响其他来源',
        tcNoRelevant: '无相关内容', tcFetchedUnused: '拉到 {n} 条，都和定位无关，没进榜',
        tcPositioning: '我的定位',
        tcPositioningPlaceholder: 'AI 工具实测、Agent、开源',
        tcNeedQuery: '先写一句定位，比如 农村赶集、乡村生活',
        tcTargets: '对标账号', tcTargetsPlaceholder: '@X 账号 或 r/版块，逗号分隔',
        tcFilterAll: '全部', tcFilterUp: '还在涨', tcFilterVideo: '适合视频',
        tcFilterGoods: '商品可借势', tcFilterUntried: '没做过的',
        tcTrendUp: '还在涨', tcTrendFresh: '刚起量', tcTrendHot: '热门',
        tcFilterEmpty: '这个筛选下没有选题，换一个看看。',
        tcSelectedLabel: '右栏是 #{rank} 详情：{title}',
        tcDetailEmpty: '点左边任意一条，看为什么值得做、怎么落。',
        tcUntitled: '未命名选题',
        tcStoppedAt: '数据停在 {day}', tcHeat: '热度',
        tcRead: '{n} 浏览', tcSaved: '{n} 赞', tcPosters: '{n} 人在发',
        tcWhyLabel: '为什么值得做：',
        tcMakeShort: '做成小号帖', tcMakeLong: '写长文', tcCopyBiz: '复制给商务', tcCopyWechat: '复制微信前 10',
        tcRepresentative: '代表帖（点击去原帖）',
        tcBreak: '拆解', tcBreakClose: '收起',
        tcBreakStageMeta: '读原片信息', tcBreakStageSubs: '取字幕',
        tcBreakStageModel: '拆结构', tcBreakPublic: '只拿到公开数据，没取到原片；下面的结论来自标题和播放表现。',
        tcBreakHook: '开头 3 秒', tcBreakTimeline: '结构', tcBreakHighlights: '最常重播',
        tcBreakVisual: '画面与节奏', tcBreakWhy: '为什么起量', tcBreakShoot: '照着拍',
        tcBreakCopy: '复制拆解', tcBreakCopied: '拆解已复制', tcBreakRetry: '重试',
        tcAngles: '可以从这几个角度写', tcQuestions: '观众可能在追问',
        tcCovers: '同题爆款封面墙', tcNoRep: '这条还没有代表帖。',
        tcPlays: '播放 {n}', tcLikeRate: '赞率 {value}%',
        tcQuota: '免费额度共享 {hour} 次/时 · {day} 次/天 · 每次扫描约 {calls} 次',
        tcCopied: '已复制', tcCopyFailed: '复制没成功，检查一下剪贴板权限。',
        tcInterval: '扫描间隔', tcEveryN: '每 {n} 分钟', tcOff: '关闭',
        tcEvery60: '1 小时', tcEvery120: '2 小时', tcEvery360: '6 小时', tcEvery720: '12 小时', tcEvery1440: '24 小时',
        tcNextScan: '下次扫描 · 约 {n} 分钟后', tcIntervalOff: '间隔扫描已关闭',
        tcLegacyTitle: '用看板生成选题',
        tcLike: '赞', tcComment: '评论', tcOpenLink: '打开原帖',
        crossTitle: '跨平台对标', crossRefresh: '刷新对标', crossSearch: '搜 X / YouTube / TikTok / Reddit',
        crossHint: '在 X、YouTube、TikTok、Reddit 上搜同一个方向；出选题时会自动带上这层对比。',
        crossEmpty: '搜一个方向，看海外同题怎么做。', crossNoHit: '这个平台暂时没有结果。',
        crossUnlock: '配置 Monid Key 后解锁 X、TikTok 和 Reddit；YouTube 现在就能用本机 yt-dlp 搜。',
        crossFailed: '这次对标没有查到，可以再试一次。',
        crossKeyNeeded: 'TikTok 和 Reddit 需要 Monid Key',
        crossConfig: '去配置', crossBy: '来自 {name}', crossDuration: '{n} 秒',
        monid: 'Monid 对标',
        monidHint: '一个 Key 打通 X、YouTube、TikTok、Reddit 的免费搜索，用来做跨平台对标。',
        monidFree: '免费额度：每小时 50 次、每天 200 次。',
        monidKey: 'Monid Key',
        monidKeyPlaceholder: '粘贴 Monid API Key',
        monidSaved: '已保存', monidNotSet: '未配置', monidChecking: '检查中…',
        monidSave: '保存 Key', monidClear: '清除', monidCleared: '已清除 Monid Key',
        monidSignup: '注册免费账号', monidKeys: '获取 API Key',
        monidOnlyKey: 'Key 只存在本机凭据库，不会写进监控状态或日志。',
        monidOptional: '也可以先不填，YouTube 会用本机 yt-dlp 搜索。',
        'error.CROSS_QUERY_REQUIRED': '先填一个要搜的方向。',
        'error.CROSS_QUOTA': 'Monid 免费额度用完了，过一会儿再试。',
        'error.CROSS_KEY_INVALID': '这个 Monid Key 没有通过校验，请检查后重填。',
        'error.CROSS_KEY_REQUIRED': '这个平台需要先配置 Monid Key。',
        'error.CROSS_TIMEOUT': 'Monid 这次没返回，稍后再试。',
        'error.CROSS_FAILED': '这次对标没有查到，可以再试一次。',
        'error.BILIBILI_UNREACHABLE': '连不上 B 站。',
        'error.MODEL_REQUIRED': '先在 DSH 里设置默认模型。',
        'error.YTDLP_MISSING': '没找到 yt-dlp，请先安装。',
        'error.FFMPEG_MISSING': '没找到 ffmpeg，请先安装。',
        'error.DOWNLOAD_FAILED': '下载失败，可以重试。',
        'error.VIDEO_NOT_FOUND': '这条视频已经不在看板里。',
        'error.BILIBILI_VERIFY': 'B 站要求验证。登录账号后再扫描。',
        'error.LOGIN_FAILED': '登录没有完成，请重试。',
        'error.LOGIN_NOT_FOUND': '这次登录已结束，请重新生成二维码。',
        'error.ACCOUNTS_UNAVAILABLE': '读不到本机凭据存储。',
        'error.ACCOUNT_NOT_FOUND': '账号已被移除。',
        'error.PLATFORM_UNSUPPORTED': '这个平台暂未支持。',
        'error.EFFECTS_CONFLICT': '去静音与跳切不能同时使用。',
        'error.EFFECTS_INVALID': '检查效果参数。',
        'error.EFFECT_PARAMS': '检查效果参数。',
        'error.EFFECT_UNKNOWN': '这个效果不支持。',
        'error.PARAMS_INVALID': '检查效果参数。',
        'error.DOWNLOAD_NOT_READY': '这条视频还没下载完。',
        'error.FFPROBE_MISSING': '没找到 ffprobe，请先安装。',
        'error.FILE_MISSING': '源文件或成片已被移走。',
        'error.MEDIA_NOT_FOUND': '文件不在了，可能已被移走。',
        'error.MEDIA_INVALID': '这个素材无法播放。',
        'error.ANALYZE_TIMEOUT': '静音检测超时，可以调整参数再试。',
        'error.PROBE_FAILED': '读不出视频信息，文件可能损坏。',
        'error.OUTPUT_DIR_UNAVAILABLE': '剪辑目录写不进去。',
        'error.INTERRUPTED': '上次剪辑被中断，可以重试。',
        'error.RENDER_NOT_FOUND': '这条剪辑任务已不存在。',
        'error.RENDER_FAILED': '剪辑失败，可以重试。',
        'proj.bar': '当前片子', 'proj.label': '片子', 'proj.more': '更多操作', 'proj.steps': '片子进度', 'proj.failed': '没有成功，请重试。',
        'proj.stage.topic': '选题', 'proj.stage.reference': '找参考', 'proj.stage.clip': '剪片中', 'proj.stage.package': '发布包', 'proj.stage.published': '已发布',
        'proj.step.done': '已完成', 'proj.step.now': '当前', 'proj.step.todo': '未开始',
        'proj.next.topic': '下一步 · 去看板找参考', 'proj.next.reference': '下一步 · 去素材', 'proj.next.clip': '下一步 · 去剪辑',
        'proj.next.package': '下一步 · 发布包', 'proj.next.published': '打开已发布',
        'proj.switch': '切换', 'proj.new': '新建', 'proj.clear': '清除当前片子（片子不会删除）',
        'proj.none': '还没选片子', 'proj.pick': '选择片子',
        'proj.cleared': '已清除当前片子，片子本身还在', 'proj.switched': '已切到「{title}」',
        'proj.createTitle': '新建片子', 'proj.fromTopic': '开做这条', 'proj.titleLabel': '标题', 'proj.titlePlaceholder': '比如：农村赶集',
        'proj.targets': '目标平台', 'proj.needTitle': '先写个标题', 'proj.needTarget': '至少选一个平台',
        'proj.watchHint': '会同时建一个同名关键词监控，盯 B 站近 7 天。', 'proj.topicFrom': '来自选题：{title}',
        'proj.create': '开做', 'proj.creating': '创建中…',
        'proj.created': '已新建片子「{title}」', 'proj.createdNoWatch': '已新建片子「{title}」；监控已满，没有再建新的',
        'proj.pickerTitle': '选择片子', 'proj.pickerAttach': '把 {count} 条加入哪个片子？', 'proj.pickerEmpty': '还没有片子，先新建一个。',
        'proj.pickerNew': '新建片子', 'proj.current': '当前', 'proj.delete': '删除片子',
        'proj.confirmDelete': '删除片子「{title}」？监控、原片和成片都会保留。', 'proj.deleted': '已删除片子',
        'proj.counts': '{downloads} 原片 · {renders} 成片',
        'proj.attach': '加入片子', 'proj.attachPick': '加入片子…', 'proj.attaching': '加入中…', 'proj.attached': '已加入 {count} 条',
        'proj.collected': '本片已收 {count} 条', 'proj.onlyWatch': '只看本片监控', 'proj.noWatch': '这个片子没有监控，显示全部',
        'proj.scope': '素材范围', 'proj.scopeAll': '全部', 'proj.scopeProject': '这个片子',
        'proj.libEmpty': '这个片子还没收素材。去看板勾选几条，点「加入片子」。',
        'aspect.label': '画幅', 'aspect.source': '原画', 'aspect.vertical': '9:16 竖屏', 'aspect.horizontal': '16:9 横屏',
        'aspect.fit': '填充方式', 'aspect.pad': '黑边', 'aspect.crop': '裁切',
        'aspect.target.tiktok': '目标 TikTok · 建议 9:16，≤10 分钟', 'aspect.target.youtube': '目标 YouTube · 建议 9:16 竖版 Shorts，≤3 分钟',
        'aspect.tooLong': '现在 {length}，超过建议的 {limit}；可以拖入点/出点裁短', 'aspect.project': '成片会归到「{title}」',
        'recut.pickEffect': '先打开至少一个效果',
        'pack.title': '发布包', 'pack.open': '发布包', 'pack.empty': '还没有发布包。用这个片子最新的一条成片生成标题、简介、标签和改造说明。',
        'pack.generate': '生成发布包', 'pack.regenerate': '重新生成', 'pack.generating': '正在生成，大约半分钟…', 'pack.generated': '发布包已生成',
        'pack.needRender': '这个片子还没有完成的成片。先去剪辑台剪一条，再回来生成。', 'pack.renderRunning': '成片还在剪，完成后就能生成。',
        'pack.render': '成片：{title}', 'pack.titles': '标题', 'pack.description': '简介', 'pack.tags': '标签',
        'pack.copy': '复制', 'pack.copyLabel': '复制{name}',
        'pack.cover': '封面', 'pack.coverHint': '从成片里挑一帧，点一下生成封面。', 'pack.coverAt': '{time} 处',
        'pack.coverCurrent': '当前封面', 'pack.coverSaved': '已设为封面', 'pack.coverNoDuration': '读不到成片时长，等成片完成再选封面。',
        'pack.sources': '原片来源', 'pack.sourcesEmpty': '还没有记录到原片来源。',
        'pack.transform': '改造方式', 'pack.transformPlaceholder': '比如：重剪节奏 + 中文字幕 + 英文标题',
        'pack.transformRequired': '必填：写清楚你改了什么，发布前要有。', 'pack.transformSaved': '已保存改造方式', 'pack.transformSame': '改造方式没有变化', 'pack.saving': '保存中…',
        'pack.checks': '发布前自检', 'pack.checksPassed': '{passed}/{total} 通过',
        'pack.check.title': '标题', 'pack.check.description': '简介', 'pack.check.tags': '标签', 'pack.check.aspect': '画幅',
        'pack.check.duration': '时长', 'pack.check.source': '来源', 'pack.check.transform': '改造说明', 'pack.check.cover': '封面', 'pack.check.license': '授权',
        'pack.fix.title': '重新生成发布包补上标题。', 'pack.fix.description': '简介不到 40 字，重新生成一次。',
        'pack.fix.tags': '每个目标平台至少 3 个标签，重新生成试试。', 'pack.fix.aspect': '在剪辑台选 9:16 或 16:9 再剪一次。',
        'pack.fix.duration': '成片偏长：TikTok ≤10 分钟，YouTube Shorts ≤3 分钟，用入点/出点裁短。',
        'pack.fix.source': '把参考原片加入片子再重新生成。', 'pack.fix.transform': '在上面填写改造方式并保存。',
        'pack.fix.cover': '在「封面」里点一帧。', 'pack.fix.license': '每条来源都要标授权，重新生成补齐。',
        'pack.links': '回填发布链接', 'pack.linkEmpty': '先粘贴发布后的链接', 'pack.linkSaved': '已回填 {platform} 链接',
        'pack.linkInvalid': '链接要以 https:// 开头，并且是 {platform} 的域名。', 'pack.linkNeedTransform': '先保存改造方式，才能回填链接。',
        'pack.linkOpen': '打开', 'pack.linkLabel': '{platform} 链接',
        'pack.export': '导出发布工程', 'pack.exportHint': '给麦田用：YouTube 可自动填，TikTok 只出文案，最后一下你自己点',
        'pack.exporting': '导出中…', 'pack.exportDone': '已导出到', 'pack.exportCopy': '复制路径', 'pack.exportCopied': '路径已复制',
        'pack.exportFailed': '导出没成功，确认 ffmpeg 可用后再试',
        'error.PROJECT_INVALID': '检查标题和目标平台。', 'error.PROJECT_LIMIT': '片子已满 50 个，先删掉不用的。',
        'error.PROJECT_NOT_FOUND': '这个片子已经不在了。', 'error.PROJECT_NEEDS_PACKAGE': '先生成发布包。',
        'error.PROJECT_NEEDS_RENDER': '这个片子还没有完成的成片，先去剪辑台剪一条。', 'error.PROJECT_NEEDS_TRANSFORM': '先填写并保存改造方式。',
        'error.PACKAGE_INVALID': '模型这次给的发布包不完整，再生成一次。', 'error.PACKAGE_LINK_INVALID': '链接域名和平台对不上，检查一下。',
        'error.COVER_INVALID': '封面时间点不对。', 'error.COVERS_UNAVAILABLE': '没有 ffmpeg，抽不了封面。',
        'error.RENDER_INVALID': '检查画幅和填充方式。',
        'tab.inspirations': '灵感', inspSub: '{videos} 条视频 · {points} 个爆笑点', inspActive: '进行中 {n}',
        inspPlaceholder: '粘贴视频链接（X、B 站、抖音、小红书、YouTube…）', inspAdd: '拆解', inspAdding: '加入中…',
        inspImport: '批量导入', inspImportTitle: '批量导入视频链接',
        inspImportPlaceholder: '粘贴多条视频链接，或 X 收藏导出的 JSON / CSV / TXT 内容',
        inspImportHint: 'X 收藏可先导出为文件，或把帖子链接粘进来。',
        inspImportFile: '选择导出文件', inspImportCount: '识别到 {count} 条链接', inspImportSubmit: '导入并拆解', inspImporting: '导入中…',
        inspOpenX: '打开 X 收藏', inspImported: '已加入 {count} 条', inspImportedSkipped: '已加入 {count} 条，{skipped} 条已在库里',
        inspAllSkipped: '这些视频已在灵感库里', inspAddFailed: '没有加入成功，检查链接后再试。', inspImportFailed: '导入没有成功，检查链接后再试。',
        inspSearch: '搜内容、爆笑点或标签', inspAllPets: '全部', inspAllGenres: '全部类型', inspGenreLabel: '类型', inspTags: '标签',
        inspEmptyTitle: '还没有灵感', inspEmptyText: '粘贴一个萌宠视频链接、批量导入，或同步 X 点赞和收藏；下载后会自动分类、描述内容、拆出爆笑点。',
        inspNoMatch: '没有符合筛选的视频。', inspClear: '清除筛选', inspQueued: '排队中', inspDownloading: '下载中 {pct}%',
        inspAnalyzing: '拆解中', inspStageAsr: '识别语音', inspStageModel: '理解画面', inspStageFrames: '抽关键帧',
        inspCancelled: '已取消', inspFailed: '失败', inspRetry: '重试', inspCancel: '取消', inspReanalyze: '重新拆解',
        inspDelete: '删除', inspConfirmDelete: '删除这条灵感？下载的视频和封面也会一起删掉。', inspDeleted: '已删除',
        inspCopied: '灵感已复制', inspCopy: '复制灵感', inspSource: '原帖', inspReveal: '在文件夹中显示',
        inspContent: '内容', inspFunnyPoints: '爆笑点', inspFunnyCount: '{n} 个爆笑点', inspFunny: '爆笑 {n}',
        inspHook: '开头', inspIdea: '创作灵感', inspCraft: '借鉴：{text}', inspWhy: '好笑在哪',
        inspBasis: '依据：{basis}', inspBasisMeta: '标题', inspBasisAsr: '语音', inspBasisFrames: '画面',
        inspSeek: '跳到 {time}', inspNoVideo: '还没有下载到本地。', inspDetail: '灵感详情',
        inspPet: '宠物', inspSourceOpen: '在原帖查看',
        xSync: '同步 X', xSyncTitle: '同步 X 点赞与收藏', xSyncHint: '用本机浏览器里的 X 登录态读取视频元数据，不保存 X 密码。',
        xSource: '来源', xLikes: '点赞', xBookmarks: '收藏', xHandle: 'X 用户名', xHandlePlaceholder: '@yourname',
        xTheme: '主题', xThemePlaceholder: '萌宠（留空显示全部）', xLimit: '数量',
        xBrowser: '浏览器登录态', xBrowserNone: '未选择浏览器', xBrowserValue: '{browser}', xOpenSettings: '去设置',
        xNeedBrowser: '先在设置里选择已登录 X 的浏览器。', xNeedTool: '未找到 gallery-dl，可自动安装，无需手动操作。',
        xStart: '开始同步', xStarting: '开始中…', xRunning: '同步中…', xRunningElapsed: '同步中… {seconds}s', xCancel: '取消同步', xRecheck: '重新检查',
        xInstallTool: '自动安装 gallery-dl', xInstallingTool: '正在自动安装 gallery-dl…', xInstallRetry: '重试安装',
        xInstalled: 'gallery-dl 已安装，可以开始同步了。', xInstallFailed: 'gallery-dl 自动安装失败，可以重试。',
        xInstallStepCheck: '正在检查运行环境…', xInstallStepBrew: '正在通过 Homebrew 安装…',
        xInstallStepPython: '正在通过 Python 安装…', xInstallStepDownload: '正在下载 gallery-dl…', xInstallStepVerify: '正在验证安装…',
        xLast: '上次同步 · {time} · {videos} 条视频', xLastAdded: '新增 {added} 条', xLastNoNew: '无新增',
        xCandidateCount: '共 {total} 条 · 待挑选 {pending} 条', xCountFound: '找到 {count} 条',
        xStatusFilter: '候选状态', xStatusPending: '待挑选 {count}', xStatusImported: '已加入 {count}', xStatusIgnored: '已忽略 {count}',
        xMatchFilter: '主题匹配', xFilterTheme: '匹配主题 {count}', xFilterAll: '全部 {count}', xSearch: '搜文案、作者或标签',
        xMatched: '匹配', xNew: '新', xSensitive: '敏感', xStateImported: '已加入', xStateIgnored: '已忽略',
        xNoCandidates: '还没有候选，点击「开始同步」读取 X 点赞或收藏。',
        xSyncingEmpty: '正在同步「{source}」… 首次同步可能需要几十秒，完成后会显示在这里。',
        xLegacyEmpty: '上次同步读取到 {videos} 条视频，但当前列表为空。重新同步即可再次显示这些视频。',
        xSyncedNoVideos: '本次扫描了 {fetched} 条帖子，没有发现视频。',
        xAllProcessed: '这一组的视频都已处理。', xAllProcessedHint: '已加入 {imported} 条 · 已忽略 {ignored} 条',
        xMatchedEmpty: '「{theme}」没有匹配到待挑选视频。', xMatchedEmptyHint: '当前待挑选共 {pending} 条。',
        xNoMatchSearch: '没有找到匹配「{query}」的视频。',
        xImportedEmpty: '还没有加入灵感库的视频。', xImportedEmptyHint: '在「待挑选」勾选后点击「拆解所选」，视频会保留在这里。',
        xIgnoredEmpty: '没有已忽略的视频。', xIgnoredEmptyHint: '忽略的视频会保留在这里，可随时恢复。',
        xResync: '再次同步', xViewPending: '查看待挑选', xViewImported: '查看已加入', xViewIgnored: '查看已忽略',
        xViewAllPending: '查看全部待挑选', xClearSearch: '清除搜索', xNoText: '（无文案）', xOpenPost: '打开原帖',
        xSelectAll: '全选当前', xSelectNone: '取消全选当前', xSelected: '已选 {count}/{max}',
        xSelectedHidden: '其中 {count} 条不在当前筛选', xSelectLimit: '一次最多拆解 50 条。',
        xSelectLimitReached: '一次最多拆解 50 条，已选前 50 条。',
        xLoadMore: '加载更多（还有 {count} 条）',
        xAnalyze: '拆解所选', xAnalyzeCount: '拆解所选 {count}', xAnalyzing: '加入中…',
        xClearSelection: '清除选择', xIgnoreSelected: '忽略所选', xRestore: '恢复', xRestoreAll: '恢复全部',
        xIgnoredToast: '已忽略 {count} 条，可在「已忽略」里恢复。', xRestoredToast: '已恢复 {count} 条到待挑选。',
        xImported: '已加入 {count} 条，开始下载拆解', xImportedSkipped: '已加入 {count} 条，{skipped} 条已在灵感库',
        xAllSkipped: '这些视频已在灵感库里', xSyncFailed: '这次 X 同步没完成，可以稍后再试。',
        'error.INSPIRATION_NO_LINKS': '没有识别到支持的视频链接。支持 X、B 站、YouTube、TikTok、抖音、小红书、Instagram、Reddit。',
        'error.INSPIRATION_TOO_MANY': '一次最多导入 50 条。', 'error.INSPIRATION_LIMIT': '灵感库已满 200 条，先删掉一些。',
        'error.INSPIRATION_NOT_FOUND': '这条灵感已不存在。', 'error.INSPIRATION_INVALID': '模型这次没给出可用的拆解，可以重试。',
        'error.INSPIRATION_FAILED': '这条没拆成，可以重试。', 'error.INSPIRATION_TIMEOUT': '拆解超时了，可以重试。',
        'error.INSPIRATION_INTERRUPTED': '上次拆解被中断，可以重试。', 'error.DOWNLOAD_DIR_UNAVAILABLE': '下载目录写不进去。',
        'error.X_SOURCE_INVALID': '选择点赞或收藏。', 'error.X_HANDLE_INVALID': '填一个有效的 X 用户名。',
        'error.X_LIMIT_INVALID': '同步数量要在 10–500 之间。', 'error.X_BROWSER_REQUIRED': '先在设置里选择已登录 X 的浏览器。',
        'error.GALLERYDL_MISSING': '没找到 gallery-dl，请打开同步 X 自动安装。', 'error.X_SYNC_RUNNING': 'X 同步正在进行中。',
        'error.DEPENDENCY_UNSUPPORTED': '不支持自动安装这个组件。', 'error.GALLERYDL_INSTALL_FAILED': 'gallery-dl 自动安装失败，请重试。',
        'error.GALLERYDL_VERIFY_FAILED': 'gallery-dl 安装后无法启动，请重试。', 'error.GALLERYDL_TIMEOUT': 'gallery-dl 安装超时，请重试。',
        'error.X_SYNC_FAILED': '这次 X 同步没完成，可以稍后再试。', 'error.X_AUTH_REQUIRED': 'X 登录态无效或过期，先在浏览器里重新登录 X。',
        'error.X_RATE_LIMITED': 'X 暂时限制了读取，过几分钟再试。', 'error.X_SYNC_TIMEOUT': 'X 同步超时了，可以重试。',
        'error.X_SYNC_TOO_LARGE': '这次拉到的数据太多，调小数量再试。', 'error.X_SYNC_CANCELLED': '同步已取消。',
        'error.X_PARSE_FAILED': '读不懂 gallery-dl 返回的数据，更新后再试。', 'error.X_SELECTION_EMPTY': '先勾选至少一条视频。',
        'error.X_SELECTION_TOO_MANY': '一次最多拆解 50 条。', 'error.X_CANDIDATE_NOT_FOUND': '这些候选已经不在列表里了。',
        'error.X_TIMELINE_UNAVAILABLE': 'X 没返回这个列表，可能未登录、隐藏了点赞，或账号暂时受限。'
      },
      en: {
        title: 'Video Workbench',
        description: 'Watch Bilibili by keyword, rank by growth and play-to-follower ratio, read subtitle-based summaries, then download and re-cut the videos you pick.',
        'sidebar.opening': 'Opening the video workbench…',
        nav: 'Workbench navigation', 'tab.topics': 'Topics', 'tab.board': 'Clips', 'tab.library': 'Library', 'tab.studio': 'Cut', 'tab.publish': 'Publish', inProgress: 'In progress',
        pubEmptyTitle: 'Nothing to publish yet',
        pubEmptyText: 'Take one topic, walk it through the board, library and cut, and the finished version lands here for titles, covers and the publish package.',
        pubPick: 'Start from topics',
        pubAgain: 'Start another',
        pubDone: 'Published',
        pubDoneEmpty: 'Nothing sent out yet. Add a link and the project stays here.',
        pubSub: 'Once a cut is ready it lands here: bilingual titles, covers and tags, then paste the link and it is out.',
        pubReadyBody: 'To publish',
        pubDoneBody: 'Published',
        pubCutting: 'Still cutting',
        run: 'Scan', running: 'Scanning', stop: 'Stop', all: 'All watches', refresh: 'Refresh',
        addWatch: 'New watch', editWatch: 'Edit watch', settings: 'Settings',
        keywords: 'Keywords', minPlay: 'Min plays', maxFans: 'Max followers', days: 'Time range', tags: 'Required tags',
        exclude: 'Exclude words', pages: 'Pages', name: 'Name', save: 'Save', cancel: 'Cancel', close: 'Close',
        'watch.basic': 'Basics', 'watch.content': 'Performance', 'watch.audience': 'Audience & recency',
        minEngagement: 'Min engagement', minFavoriteRate: 'Min favourite rate', minPlayFan: 'Min plays/follower',
        minDuration: 'Min length', maxDuration: 'Max length', shape: 'Video type', minFans: 'Min followers',
        excludeOrg: 'Exclude organisations', maxAgeHours: 'Max age', seenMode: 'Already seen',
        fansRange: 'Followers', fansMin: 'Min', fansMax: 'Max', switchOn: 'On', switchOff: 'Off',
        'shape.any': 'Any', 'shape.original': 'Original', 'shape.repost': 'Repost',
        'seen.skip': 'Skip', 'seen.show': 'Show', unitSeconds: 's', unitHours: 'h', unitPercent: '%', unitTimes: 'plays',
        delete: 'Delete', confirmDelete: 'Delete this watch and its history?',
        empty: 'No watches yet. Add a keyword to see today’s results.',
        emptyBoard: 'No matches yet. Scan once, or relax the play and follower limits.',
        noFilterMatch: 'No videos match these filters.', clearFilter: 'Clear filters',
        search: 'Search title, uploader or tag', sort: 'Sort', sortHeat: 'By heat', sortVelocity: 'By growth', sortRatio: 'By play/follower', sortPlay: 'By plays', sortNew: 'Newest',
        onlyFresh: 'New this run', selected: '{count} selected', download: 'Download', summarize: 'Summarize',
        summaryPending: 'Reading…', summaryAsr: 'Transcribing…', summaryEmpty: 'Summarize', summaryFailed: 'Failed, retry', viewSummary: 'Summary',
        fans: '{count} followers', fansShort: '{count} followers', fansUnknown: 'Followers unknown', play: '{count} plays', ratio: 'Play/follower {value}×',
        ratioLabel: 'Play/follower', ratioHot: 'Underdog hit', freshLabel: 'New', returning: 'Returning', topRatio: 'Top ratio', monitors: 'Watches',
        velocity: '{value}/h', velocityAverage: 'avg {value}/h', velocityObserved: 'Measured over {hours} h', velocityLifetime: 'Average since publication',
        measured: 'measured', average: 'avg', minutes: '{n} min', hoursShort: '{n} h', sincePublish: 'since publish',
        heat: 'Heat', heatScore: 'Heat score', heatRatio: 'Ratio', heatVelocity: 'Growth', heatEngagement: 'Engagement', heatFavorite: 'Favourites',
        rank: 'Rank {n}', rankUp: '+{n}', rankDown: '-{n}', avgEngagement: 'Avg engagement', maxVelocity: 'Top growth',
        growth: '24h +{value}', engagement: '{value}% engaged', tagMode: 'Tag match', tagAny: 'Any', tagAll: 'All', tags_label: 'Frequent tags',
        tagInclude: 'Only', tagExclude: 'Exclude', viewVideos: 'Videos', viewCreators: 'Uploaders', view: 'View', creatorHits: '{count} hits',
        creatorBest: 'Best {value}×', creatorVideos: 'Videos', openSpace: 'Open channel', creatorFilter: 'Uploader: {name}',
        basisSubtitle: 'Subtitles', basisAsr: 'Transcript', basisMetadata: 'Metadata', basisComments: 'Title + top comments', basisFrames: 'Frames', basisLabel: 'From {basis}',
        'missing.LOGIN_REQUIRED': 'Sign in to read subtitles', 'missing.SUBTITLE_MISMATCH': 'AI subtitles did not match the video and were ignored',
        'missing.NO_SUBTITLE': 'No subtitles', 'missing.SUBTITLE_FAILED': 'Subtitles could not be read',
        'asr.done': 'Transcribed locally', 'asr.NO_LOCAL_FILE': 'Download to transcribe the speech', 'asr.ASR_UNAVAILABLE': 'Local transcription is not set up',
        'asr.ASR_TIMEOUT': 'Transcription timed out', 'asr.ASR_EMPTY': 'No speech recognized', 'asr.ASR_FAILED': 'Transcription failed',
        visual: 'Visuals', official: 'Bilibili AI summary', asrMissing: 'Transcription not set up', asrMissingHint: 'Install whisper-cli and a ggml model to summarize downloaded videos without subtitles from their speech',
        sourceAccount: 'Account {name}', sourceGuest: 'Guest', sourcePage: 'Search page', needVerify: 'Sign-in or verification needed',
        accounts: 'Accounts', signIn: 'Sign in', addAccount: 'Add with QR', scanHint: 'Scan with the Bilibili app', scanned: 'Scanned. Confirm on your phone.',
        qrExpired: 'QR code expired', refreshQr: 'New QR code', setActive: 'Use', current: 'Current', check: 'Check', remove: 'Remove',
        confirmRemove: 'Remove this account? Its saved sign-in on this computer is deleted.', statusOk: 'Valid', statusExpired: 'Expired', comingSoon: 'Not yet supported',
        'platform.bilibili': 'Bilibili', 'platform.douyin': 'Douyin', 'platform.xiaohongshu': 'Xiaohongshu', vip: 'VIP', signedIn: 'Signed in as {name}',
        platforms: 'Platforms', accountCount: '{count} accounts', accountCountOne: '{count} account',
        pageFallback: 'When signed out and the API asks for verification, read the search page', partialVerify: 'Partial results: Bilibili asked for verification',
        cancelDownload: 'Cancel', retry: 'Retry', reveal: 'Show in folder', revealFinder: 'Show in Finder', clearDone: 'Clear finished',
        recutStart: 'Start re-cut', recutEffects: 'Effects',
        planLabel: 'Plans', planNew: 'New plan', planUntitled: 'Untitled plan', planRename: 'Rename', planDuplicate: 'Duplicate',
        planDelete: 'Delete plan', planConfirmDelete: 'Delete this plan? Rendered files stay on disk.', planNamePlaceholder: 'Plan name',
        planDraft: 'Draft', planRendered: 'Rendered', planDirty: 'Unrendered changes', planLatest: 'Up to date',
        planRender: 'Render', planRenderChanges: 'Render changes', planChanged: 'Changed',
        planFromBreakdown: 'Use as edit plan', planPickSource: 'Pick an original', planPickEmpty: 'No downloaded originals yet.',
        planCreated: 'Plan created', planDeleted: 'Plan deleted', planFailed: 'That plan did not save. Try again.', planSaveFailed: 'Plan save failed',
        planEmpty: 'No plan yet — change anything and render.',
        'effect.clean': 'Remove silence', 'effect.jump': 'Jump cuts', 'effect.decimate': 'Decimate', 'effect.sweep': 'Light sweep',
        'effect.clean.conflict': 'Not with jump cuts', 'effect.jump.conflict': 'Not with silence removal',
        'param.threshold': 'Threshold', 'param.minSilence': 'Min silence', 'param.padding': 'Padding',
        'param.every': 'Interval', 'param.drop': 'Drop', 'param.fps': 'Frame rate',
        'param.period': 'Period', 'param.intensity': 'Intensity', 'param.slope': 'Slope', 'param.warmth': 'Warmth',
        'fxHint.clean': 'Cut below -{threshold}dB for ≥ {minSilence}s', 'fxHint.jump': 'Drop {drop}s every {every}s',
        'fxHint.decimate': 'Down to {fps} fps', 'fxHint.sweep': 'A warm sweep every {period}s',
        'recut.range': 'Between {min} and {max}', 'recut.integer': 'Whole number only', 'recut.dropBelow': 'Below the interval',
        'recut.summary': 'Output: {effects}', 'recut.none': 'No effects',
        renderClear: 'Clear finished', renderQueuedToast: 'Added to the re-cut queue', downloadQueuedToast: '{count} added to downloads',
        renderQueued: 'Queued', renderRunning: 'Rendering', renderDone: 'Done', renderFailed: 'Failed', renderCancelled: 'Cancelled',
        dir: 'Download folder', chooseDir: 'Choose folder', time: 'Time', browser: 'Browser cookies',
        scanSchedule: 'Scan this watch automatically', scanScheduleHint: 'Each watch has its own plan: a daily time or an interval. Turn it off to scan manually only.',
        scheduleDaily: 'Daily at a time', scheduleInterval: 'Every interval', scanInterval: 'Scan interval', scanMode: 'Scan plan',
        everyMinutes: 'Every {n} min', everyHours: 'Every {n} h',
        scheduleInline: 'Set scan times per watch',
        browserNone: 'None', tools: 'Tools', toolsOk: 'yt-dlp and ffmpeg ready', toolsMissing: 'Missing {name}',
        lastRun: 'Scanned {time}', never: 'Never scanned', freshBadge: '{count} new',
        partial: 'Partial results: rate limited', partialStats: 'Some metrics incomplete', partialRank: 'Ranking unavailable', failed: 'Failed: {code}', cancelled: 'Cancelled',
        pageCoverage: 'API throttled; read the search page instead. Results follow relevance order, and play counts are filtered and sorted locally.',
        runningWatch: 'Scanning “{name}” · {phase}', queuedWatches: '{count} queued',
        runningDownloads: '{count} downloading', runningRenders: '{count} re-cutting', scanProgress: 'Scan progress',
        openBilibili: 'Open on Bilibili', points: 'Highlights', angle: 'Angle to borrow',
        language: 'Language', saveFailed: 'Could not save. Try again.', loadFailed: 'Could not load the board.',
        kwPlaceholder: 'Separate with commas or new lines', tagPlaceholder: 'Separate with commas',
        days7: '{n} days', videos: '{count} videos', matched: 'Matched', candidate: 'Candidates', searched: 'Searched',
        funnel: 'Searched {searched} → candidates {candidates} → matched {matched}',
        ruleMinPlay: 'Plays ≥ {value}', ruleMaxFans: 'Followers ≤ {value}',
        copied: 'Copied', copyLink: 'Copy link', summarizeSelected: 'Summarize selected', clearSelection: 'Clear selection', pick: 'Select {title}',
        scheduledOn: 'Scans daily at {time}', scheduleOff: 'Daily scan off',
        detail: 'Video details', sheetResize: 'Resize details', sheetResizeHint: 'Drag to resize, double-click to reset',
        playInline: 'Play', stopPlay: 'Stop playback', localSource: 'Local file', embedded: 'Embedded player',
        metricPlay: 'Plays', metricAverage: 'Avg growth', metricObserved: 'Measured growth', perHour: '/h',
        'stat.like': 'Likes', 'stat.favorite': 'Favorites', 'stat.comment': 'Comments', 'stat.danmaku': 'Danmaku',
        'stat.coin': 'Coins', 'stat.share': 'Shares',
        publishedDays: 'Published {n} d ago', publishedHours: 'Published {n} h ago',
        content: 'Content', noSummary: 'Not summarized yet', downloadToLibrary: 'Download to library', downloadingPct: 'Downloading {value}%',
        downloaded: 'Downloaded', toStudio: 'Re-cut',
        libSub: '{sources} originals · {renders} re-cuts', libSubOneRender: '{sources} originals · {renders} re-cut', libSearch: 'Search library', libKind: 'Asset type',
        libAll: 'All', libSources: 'Originals', libRenders: 'Re-cuts', toBoard: 'Pick from board',
        groupActive: 'In progress', groupDone: 'Assets', localAssets: 'On this computer', usage: 'Used', recent: 'Recent', openStudio: 'Open studio',
        libEmpty: 'No assets yet', libEmptyText: 'Download a video from the board. Originals and re-cuts both land here.', libNoMatch: 'No matching assets',
        waiting: 'Waiting', needRetry: 'Retry needed', statusDownloading: 'Downloading', statusQueued: 'Queued', downloadInterrupted: 'Download interrupted. You can retry.',
        clearRecords: 'Clear records', confirmClearDownloads: 'Clear download records? Files stay on disk, but finished originals leave the library.',
        confirmClearRenders: 'Clear re-cut records? Output files stay on disk.', libraryFailed: 'Could not load the library. Showing local records.',
        libSelect: 'Select', libSelectDone: 'Cancel', libSelected: '{count} selected', libSelectAll: 'Select all', libSelectNone: 'Select none',
        libDelete: 'Delete', libDeleteFiles: 'Also delete local files', libDeleteFilesHint: 'Records only by default; files stay on disk',
        confirmDeleteAssets: 'Delete {count} asset records? Local files stay on disk.',
        confirmDeleteAssetsFiles: 'Delete {count} assets and their local files? This cannot be undone.',
        confirmDeleteAssetsCascade: 'Deleting an original also removes the re-cuts made from it.',
        libDeleted: 'Deleted {count} assets', libDeletedSkipped: 'Deleted {count} assets, skipped {skipped} in-progress item(s)',
        libDeletedKept: '{count} file(s) outside the library folder were kept',
        player: 'Play asset', playFailed: 'This file cannot be played here. Open it in its folder instead.', finishedAt: 'Finished {time}',
        noSources: 'Download an original first', noSourcesText: 'The studio only works on videos saved to this computer. Download one from the board, then come back.',
        compare: 'Compare', compareBefore: 'Original', compareAfter: 'Re-cut', stampRender: 'Output', stampPreview: 'Preview',
        timeline: 'Timeline', keep: 'Kept', jumpRemoved: '{count} jump cuts', silenceFound: '{count} silences', analyzing: 'Detecting silence…',
        trimIn: 'In', trimOut: 'Out',
        'error.TRIM_INVALID': 'The in and out points need at least 1 second between them.',
        analyzeFailed: 'Silence detection failed', queue: 'Re-cut queue', queueCounts: '{active} running · {done} done', queueEmpty: 'No re-cuts yet',
        sourceMissing: 'File missing',
        'error.NETWORK': 'Cannot reach the workbench service. Check that the plugin is enabled.',
        'error.WATCH_KEYWORDS_REQUIRED': 'Add at least one keyword.',
        'error.WATCH_CHANNEL_REQUIRED': 'Find and select an uploader first.',
        'error.WATCH_INVALID': 'Check the numbers and the name.',
        'error.BILIBILI_RATE_LIMITED': 'Bilibili is rate limiting. Try again later.',
        crossTitle: 'Cross-platform benchmark', crossRefresh: 'Refresh benchmark', crossSearch: 'Search X, YouTube, TikTok and Reddit',
        crossHint: 'Search the same angle elsewhere; topic drafts pick this comparison up automatically.',
        crossEmpty: 'Search an angle to see how it lands overseas.', crossNoHit: 'No results from this platform yet.',
        crossUnlock: 'Add a Monid key to unlock X, TikTok and Reddit. YouTube already works through the local yt-dlp search.',
        crossFailed: 'The benchmark could not be fetched. Try again.',
        crossKeyNeeded: 'TikTok and Reddit need a Monid key',
        crossConfig: 'Configure', crossBy: 'from {name}', crossDuration: '{n}s',
        monid: 'Monid benchmark',
        monidHint: 'One key covers free search on X, YouTube, TikTok and Reddit for cross-platform benchmarking.',
        monidFree: 'Free tier: 50 calls an hour, 200 a day.',
        monidKey: 'Monid key',
        monidKeyPlaceholder: 'Paste your Monid API key',
        monidSaved: 'Saved', monidNotSet: 'Not configured', monidChecking: 'Checking…',
        monidSave: 'Save key', monidClear: 'Clear', monidCleared: 'Monid key removed',
        monidSignup: 'Create a free account', monidKeys: 'Get an API key',
        monidOnlyKey: 'The key stays in the local credential store, never in state or logs.',
        monidOptional: 'Optional: YouTube falls back to the local yt-dlp search.',
        'error.CROSS_QUERY_REQUIRED': 'Type something to benchmark.',
        'error.CROSS_QUOTA': 'The Monid free tier is used up. Try again a little later.',
        'error.CROSS_KEY_INVALID': 'That Monid key did not verify. Check it and save again.',
        'error.CROSS_KEY_REQUIRED': 'This platform needs a Monid key first.',
        'error.CROSS_TIMEOUT': 'Monid did not answer this time. Try again.',
        'error.CROSS_FAILED': 'The benchmark could not be fetched. Try again.',
        'error.BILIBILI_UNREACHABLE': 'Bilibili is unreachable.',
        'error.MODEL_REQUIRED': 'Choose a default model in DSH first.',
        'error.YTDLP_MISSING': 'yt-dlp was not found. Install it first.',
        'error.FFMPEG_MISSING': 'ffmpeg was not found. Install it first.',
        'error.DOWNLOAD_FAILED': 'Download failed. You can retry.',
        'error.VIDEO_NOT_FOUND': 'This video is no longer on the board.',
        'error.BILIBILI_VERIFY': 'Bilibili asked for verification. Sign in, then scan again.',
        'error.LOGIN_FAILED': 'Sign-in did not finish. Try again.',
        'error.LOGIN_NOT_FOUND': 'This sign-in ended. Generate a new QR code.',
        'error.ACCOUNTS_UNAVAILABLE': 'The credential store on this computer is unavailable.',
        'error.ACCOUNT_NOT_FOUND': 'The account was removed.',
        'error.PLATFORM_UNSUPPORTED': 'This platform is not supported yet.',
        'error.EFFECTS_CONFLICT': 'Silence removal and jump cuts cannot be combined.',
        'error.EFFECTS_INVALID': 'Check the effect settings.',
        'error.EFFECT_PARAMS': 'Check the effect settings.',
        'error.EFFECT_UNKNOWN': 'That effect is not supported.',
        'error.PARAMS_INVALID': 'Check the effect settings.',
        'error.DOWNLOAD_NOT_READY': 'This download is not finished yet.',
        'error.FFPROBE_MISSING': 'ffprobe was not found. Install it first.',
        'error.FILE_MISSING': 'The source or the result was moved.',
        'error.MEDIA_NOT_FOUND': 'The file is missing. It may have been moved.',
        'error.MEDIA_INVALID': 'This asset cannot be played.',
        'error.ANALYZE_TIMEOUT': 'Silence detection timed out. Adjust the settings and try again.',
        'error.PROBE_FAILED': 'The video details could not be read.',
        'error.OUTPUT_DIR_UNAVAILABLE': 'The re-cut folder is not writable.',
        'error.INTERRUPTED': 'The last re-cut was interrupted. You can retry.',
        'error.RENDER_NOT_FOUND': 'This render no longer exists.',
        'error.RENDER_FAILED': 'Re-cut failed. You can retry.',
        topicsEmpty: 'No topics yet',
        topicsEmptyText: 'Pick a few videos on the board, then draft topics around a direction.',
        topicsSub: '{videos} sampled videos · {comments} demand comments · drafted {time}',
        topicsNoTime: '{videos} sampled videos · {comments} demand comments · not drafted yet',
        tcEmptyLead: 'Write a direction under “I want to make” above, e.g. {hint}; the four lanes look across X / YouTube / TikTok / Reddit.',
        tcDirectionExamples: 'village markets, country life, market food',
        tcHeroTitle: 'Not sure what to make? Pick a direction, then take one',
        tcHeroText: 'Describe what you want to make. Four free lanes cluster the same topic across platforms into one board; take a row and it becomes a project with its own watch, clips and cut.',
        tcStep1: 'Set a direction',
        tcStep2: 'Read the board',
        tcStep3: 'Take one',
        tcDirectionLabel: 'I want to make',
        tcDirectionEmpty: 'e.g. village markets, country life, market food',
        tcBriefMore: 'Add benchmark accounts (optional)',
        tcBriefLess: 'Hide benchmark accounts',
        tcBriefNote: 'Benchmarks show what those accounts post; without them the scan still follows your direction.',
        tcScanHint: 'about {calls} calls · free tier',
        tcBoardHint: 'Rows come from X / YouTube / TikTok / Reddit.',
        tcListHead: 'Topic',
        tcListHeadHeat: 'Heat',
        tcListHeadDo: 'Take',
        tcTake: 'Take',
        tcPickHint: 'Open a row for the reasoning, or take it straight away',
        tcShowLegacy: 'Prefer drafting from the Bilibili board?',
        tcLegacyHint: 'The other path: pick samples on the board, then let the model draft topics from comments.',
        focusPlaceholder: 'Optional direction, up to 200 characters',
        draftTopics: 'Generate from board',
        drafting: 'Drafting…',
        draftFailed: 'Nothing came back this time. Try again.',
        draftNoModel: 'Choose a default model in DSH before drafting topics.',
        exportTopics: 'Export',
        exportDone: 'Topics exported',
        demandTitle: 'Audience demand',
        demandSample: '{videos} videos · {comments} comments',
        demandEmpty: 'No comment demand in this sample yet.',
        demandQuestion: 'Questions',
        demandComplaint: 'Complaints',
        demandRequest: 'Requests',
        demandMore: 'More of this',
        demandOther: 'Other',
        watchKind: 'Watch type',
        kindKeyword: 'Keyword',
        kindChannel: 'Uploader',
        channelPlaceholder: 'Uploader name',
        channelFind: 'Find',
        channelMissing: 'No uploader with that name.',
        channelFound: '@{name} · {fans} followers',
        channelChange: 'Change',
        channelPages: 'Submission pages',
        budget: 'About {requests} requests · ~{minutes} min',
        topicEvidence: 'Evidence',
        topicFormat: 'Format',
        tcTitle: 'Topic center',
        tcSnapshotAt: 'Snapshot {time} · reused within 15 min',
        tcNoSnapshot: 'No snapshot yet — scan once to fill it.',
        tcPillLive: 'Ready', tcPillEmpty: 'Not scanned', tcBgScanning: 'Scanning in background…',
        tcScan: 'Draft topics', tcScanOnce: 'Scan once', tcScanning: 'Scanning…', tcRefresh: 'Refresh',
        tcLoadFailed: 'The topic center did not load. Try again.',
        'error.TOPIC_QUERY_REQUIRED': 'Add a positioning line or topic first, then draft.',
        'error.TOPIC_CENTER_FAILED': 'This scan did not go through. Try again in a moment.',
        'error.BREAKDOWN_UNSUPPORTED': 'This link has no source video to break down.',
        'error.BREAKDOWN_BLOCKED': 'The platform blocked the source, so this breakdown did not run. You can retry.',
        'error.BREAKDOWN_TIMEOUT': 'The breakdown timed out. Try again.',
        'error.BREAKDOWN_INVALID': 'The model did not return a usable breakdown. Try again.',
        'error.BREAKDOWN_FAILED': 'This one did not break down. You can retry.',
        'error.BREAKDOWN_CANCELLED': 'The breakdown was cancelled.',
        tcLaneLabel: 'Sources',
        tcLaneSettings: 'Sources',
        tcLaneOff: 'Off', tcLaneNeedKey: 'Needs key',
        tcLaneTimeoutShort: 'Timed out', tcLaneQuotaShort: 'Quota spent', tcLaneFailedShort: 'Failed',
        tcLaneKeepOne: 'Keep at least one source on',
        tcLaneSettingsHint: 'These only change settings; the next scan uses them.',
        tcLaneVolume: '{n} {unit} on this lane',
        tcStatusOff: 'Not scanned',
        tcConfigure: 'Configure', tcNeedKeyHint: 'Add a key to pull data',
        tcItems: '{n}', tcPlay: 'plays', tcTopEmpty: 'Nothing captured yet',
        tcLaneTimeout: 'This lane timed out; refresh to retry',
        tcLaneQuota: 'Free quota is spent; try again in an hour',
        tcLaneFailed: 'This lane failed; the other sources still work',
        tcNoRelevant: 'Nothing relevant', tcFetchedUnused: '{n} fetched, none on topic — left out of the board',
        tcPositioning: 'My positioning',
        tcPositioningPlaceholder: 'AI tool teardowns, agents, open source',
        tcNeedQuery: 'Add a positioning line, e.g. rural markets, country life',
        tcTargets: 'Benchmark accounts', tcTargetsPlaceholder: '@handle or r/subreddit, comma separated',
        tcFilterAll: 'All', tcFilterUp: 'Still rising', tcFilterVideo: 'Fits video',
        tcFilterGoods: 'Product angle', tcFilterUntried: 'Untried',
        tcTrendUp: 'rising', tcTrendFresh: 'new', tcTrendHot: 'hot',
        tcFilterEmpty: 'No topic matches this filter. Try another one.',
        tcSelectedLabel: 'Right panel: #{rank} {title}',
        tcDetailEmpty: 'Pick a topic on the left to see why it works and how to ship it.',
        tcUntitled: 'Untitled topic',
        tcStoppedAt: 'Data as of {day}', tcHeat: 'Heat',
        tcRead: '{n} views', tcSaved: '{n} likes', tcPosters: '{n} posting',
        tcWhyLabel: 'Why it works: ',
        tcMakeShort: 'Make a short post', tcMakeLong: 'Write long form', tcCopyBiz: 'Copy for business', tcCopyWechat: 'Copy top 10 for WeChat',
        tcRepresentative: 'Representative posts (open source)',
        tcBreak: 'Break down', tcBreakClose: 'Close',
        tcBreakStageMeta: 'Reading source', tcBreakStageSubs: 'Fetching captions',
        tcBreakStageModel: 'Breaking it down', tcBreakPublic: 'Only public data came back — no source video. The notes below rest on the title and its performance.',
        tcBreakHook: 'First 3 seconds', tcBreakTimeline: 'Structure', tcBreakHighlights: 'Most replayed',
        tcBreakVisual: 'Picture and pace', tcBreakWhy: 'Why it took off', tcBreakShoot: 'Shoot it like this',
        tcBreakCopy: 'Copy breakdown', tcBreakCopied: 'Breakdown copied', tcBreakRetry: 'Retry',
        tcAngles: 'Angles you can take', tcQuestions: 'What viewers are likely asking',
        tcCovers: 'Hit covers on this topic', tcNoRep: 'No representative post yet.',
        tcPlays: '{n} plays', tcLikeRate: '{value}% likes',
        tcQuota: 'Shared free quota: {hour}/hour · {day}/day · about {calls} per scan',
        tcCopied: 'Copied', tcCopyFailed: 'Copy failed — check clipboard permission.',
        tcInterval: 'Scan interval', tcEveryN: 'Every {n} min', tcOff: 'Off',
        tcEvery60: '1 hour', tcEvery120: '2 hours', tcEvery360: '6 hours', tcEvery720: '12 hours', tcEvery1440: '24 hours',
        tcNextScan: 'Next scan · in about {n} min', tcIntervalOff: 'Interval scanning is off',
        tcLegacyTitle: 'Draft from the board',
        tcLike: 'likes', tcComment: 'comments', tcOpenLink: 'Open source post',
        'proj.bar': 'Current project', 'proj.label': 'Project', 'proj.more': 'More actions', 'proj.steps': 'Project progress', 'proj.failed': 'That did not work. Try again.',
        'proj.stage.topic': 'Topic', 'proj.stage.reference': 'References', 'proj.stage.clip': 'Cutting', 'proj.stage.package': 'Package', 'proj.stage.published': 'Published',
        'proj.step.done': 'done', 'proj.step.now': 'current', 'proj.step.todo': 'not started',
        'proj.next.topic': 'Next · Find references', 'proj.next.reference': 'Next · Open library', 'proj.next.clip': 'Next · Re-cut',
        'proj.next.package': 'Next · Package', 'proj.next.published': 'Open published post',
        'proj.switch': 'Switch', 'proj.new': 'New', 'proj.clear': 'Clear current project (it is not deleted)',
        'proj.none': 'No project selected', 'proj.pick': 'Choose project',
        'proj.cleared': 'Project cleared; it is still saved', 'proj.switched': 'Switched to “{title}”',
        'proj.createTitle': 'New project', 'proj.fromTopic': 'Make this', 'proj.titleLabel': 'Title', 'proj.titlePlaceholder': 'e.g. Country market day',
        'proj.targets': 'Target platforms', 'proj.needTitle': 'Add a title first', 'proj.needTarget': 'Pick at least one platform',
        'proj.watchHint': 'A keyword watch with the same name is created to track Bilibili over the last 7 days.', 'proj.topicFrom': 'From topic: {title}',
        'proj.create': 'Start', 'proj.creating': 'Creating…',
        'proj.created': 'Project “{title}” created', 'proj.createdNoWatch': 'Project “{title}” created; the watch limit is reached, so no new watch',
        'proj.pickerTitle': 'Choose a project', 'proj.pickerAttach': 'Add {count} to which project?', 'proj.pickerEmpty': 'No projects yet. Create one first.',
        'proj.pickerNew': 'New project', 'proj.current': 'Current', 'proj.delete': 'Delete project',
        'proj.confirmDelete': 'Delete “{title}”? Its watch, originals and re-cuts stay.', 'proj.deleted': 'Project deleted',
        'proj.counts': '{downloads} originals · {renders} re-cuts',
        'proj.attach': 'Add to project', 'proj.attachPick': 'Add to project…', 'proj.attaching': 'Adding…', 'proj.attached': '{count} added',
        'proj.collected': '{count} in this project', 'proj.onlyWatch': 'Only this project’s watch', 'proj.noWatch': 'This project has no watch; showing all',
        'proj.scope': 'Asset scope', 'proj.scopeAll': 'All', 'proj.scopeProject': 'This project',
        'proj.libEmpty': 'Nothing in this project yet. Tick a few videos on the board and choose “Add to project”.',
        'aspect.label': 'Frame', 'aspect.source': 'Original', 'aspect.vertical': '9:16 vertical', 'aspect.horizontal': '16:9 landscape',
        'aspect.fit': 'Fit', 'aspect.pad': 'Letterbox', 'aspect.crop': 'Crop',
        'aspect.target.tiktok': 'Target TikTok · 9:16 suggested, ≤10 min', 'aspect.target.youtube': 'Target YouTube · 9:16 Shorts suggested, ≤3 min',
        'aspect.tooLong': 'Now {length}, over the suggested {limit}; drag the in/out points to trim', 'aspect.project': 'The re-cut joins “{title}”',
        'recut.pickEffect': 'Turn on at least one effect',
        'pack.title': 'Publish package', 'pack.open': 'Package', 'pack.empty': 'No package yet. Generate titles, description, tags and a transform note from this project’s latest re-cut.',
        'pack.generate': 'Generate package', 'pack.regenerate': 'Regenerate', 'pack.generating': 'Generating, about 30 seconds…', 'pack.generated': 'Package ready',
        'pack.needRender': 'This project has no finished re-cut yet. Make one in the studio, then come back.', 'pack.renderRunning': 'The re-cut is still rendering; generate when it finishes.',
        'pack.render': 'Re-cut: {title}', 'pack.titles': 'Titles', 'pack.description': 'Description', 'pack.tags': 'Tags',
        'pack.copy': 'Copy', 'pack.copyLabel': 'Copy {name}',
        'pack.cover': 'Cover', 'pack.coverHint': 'Pick a frame from the re-cut; click to grab the cover.', 'pack.coverAt': 'at {time}',
        'pack.coverCurrent': 'Current cover', 'pack.coverSaved': 'Cover set', 'pack.coverNoDuration': 'The re-cut length is unknown; pick a cover once it finishes.',
        'pack.sources': 'Original sources', 'pack.sourcesEmpty': 'No original sources recorded yet.',
        'pack.transform': 'How it was transformed', 'pack.transformPlaceholder': 'e.g. re-paced, Chinese subtitles, English title',
        'pack.transformRequired': 'Required: say what you changed before publishing.', 'pack.transformSaved': 'Transform note saved', 'pack.transformSame': 'The transform note has not changed', 'pack.saving': 'Saving…',
        'pack.checks': 'Pre-publish checks', 'pack.checksPassed': '{passed}/{total} passed',
        'pack.check.title': 'Titles', 'pack.check.description': 'Description', 'pack.check.tags': 'Tags', 'pack.check.aspect': 'Frame',
        'pack.check.duration': 'Length', 'pack.check.source': 'Sources', 'pack.check.transform': 'Transform note', 'pack.check.cover': 'Cover', 'pack.check.license': 'License',
        'pack.fix.title': 'Regenerate the package to fill in the titles.', 'pack.fix.description': 'The description is under 40 characters; regenerate it.',
        'pack.fix.tags': 'Each target platform needs 3 or more tags; regenerate.', 'pack.fix.aspect': 'Re-cut at 9:16 or 16:9 in the studio.',
        'pack.fix.duration': 'Too long: TikTok ≤10 min, YouTube Shorts ≤3 min. Trim with the in/out points.',
        'pack.fix.source': 'Add the reference originals to the project, then regenerate.', 'pack.fix.transform': 'Fill in the transform note above and save it.',
        'pack.fix.cover': 'Click a frame under Cover.', 'pack.fix.license': 'Every source needs a license; regenerate.',
        'pack.links': 'Published links', 'pack.linkEmpty': 'Paste the published link first', 'pack.linkSaved': '{platform} link saved',
        'pack.linkInvalid': 'Use an https:// link on a {platform} domain.', 'pack.linkNeedTransform': 'Save the transform note before adding links.',
        'pack.linkOpen': 'Open', 'pack.linkLabel': '{platform} link',
        'pack.export': 'Export publish project', 'pack.exportHint': 'For Maitian: YouTube fills automatically, TikTok gets copy only — the last click is yours.',
        'pack.exporting': 'Exporting…', 'pack.exportDone': 'Exported to', 'pack.exportCopy': 'Copy path', 'pack.exportCopied': 'Path copied',
        'pack.exportFailed': 'Export didn’t finish. Check that ffmpeg is available and try again.',
        'error.PROJECT_INVALID': 'Check the title and target platforms.', 'error.PROJECT_LIMIT': 'You already have 50 projects. Delete one you no longer need.',
        'error.PROJECT_NOT_FOUND': 'This project no longer exists.', 'error.PROJECT_NEEDS_PACKAGE': 'Generate the package first.',
        'error.PROJECT_NEEDS_RENDER': 'This project has no finished re-cut yet. Make one in the studio.', 'error.PROJECT_NEEDS_TRANSFORM': 'Fill in and save the transform note first.',
        'error.PACKAGE_INVALID': 'The model returned an incomplete package. Generate again.', 'error.PACKAGE_LINK_INVALID': 'That link does not match the platform.',
        'error.COVER_INVALID': 'That cover time is not valid.', 'error.COVERS_UNAVAILABLE': 'ffmpeg is missing, so covers cannot be grabbed.',
        'error.RENDER_INVALID': 'Check the frame and fit settings.',
        'tab.inspirations': 'Inspiration', inspSub: '{videos} videos · {points} funny beats', inspActive: '{n} running',
        inspPlaceholder: 'Paste a video link (X, Bilibili, Douyin, Xiaohongshu, YouTube…)', inspAdd: 'Analyze', inspAdding: 'Adding…',
        inspImport: 'Batch import', inspImportTitle: 'Import video links',
        inspImportPlaceholder: 'Paste multiple video links or an exported X bookmarks file (JSON / CSV / TXT)',
        inspImportHint: 'Export X bookmarks to a file, or paste post links directly.',
        inspImportFile: 'Choose export file', inspImportCount: '{count} links found', inspImportSubmit: 'Import and analyze', inspImporting: 'Importing…',
        inspOpenX: 'Open X bookmarks', inspImported: 'Added {count}', inspImportedSkipped: 'Added {count}, {skipped} already saved',
        inspAllSkipped: 'These videos are already in the library', inspAddFailed: 'Could not add these links. Check them and try again.', inspImportFailed: 'Import did not go through. Check the links and try again.',
        inspSearch: 'Search content, funny beats or tags', inspAllPets: 'All', inspAllGenres: 'All types', inspGenreLabel: 'Type', inspTags: 'Tags',
        inspEmptyTitle: 'No inspiration yet', inspEmptyText: 'Paste a pet video link, import a batch, or sync X likes and bookmarks. Each clip is downloaded, classified, described and broken into funny beats.',
        inspNoMatch: 'No clips match these filters.', inspClear: 'Clear filters', inspQueued: 'Queued', inspDownloading: 'Downloading {pct}%',
        inspAnalyzing: 'Analyzing', inspStageAsr: 'Transcribing', inspStageModel: 'Reading visuals', inspStageFrames: 'Extracting frames',
        inspCancelled: 'Cancelled', inspFailed: 'Failed', inspRetry: 'Retry', inspCancel: 'Cancel', inspReanalyze: 'Re-analyze',
        inspDelete: 'Delete', inspConfirmDelete: 'Delete this inspiration? The downloaded video and cover will be removed too.', inspDeleted: 'Deleted',
        inspCopied: 'Inspiration copied', inspCopy: 'Copy inspiration', inspSource: 'Source', inspReveal: 'Show in folder',
        inspContent: 'Content', inspFunnyPoints: 'Funny beats', inspFunnyCount: '{n} funny beats', inspFunny: '{n} funny',
        inspHook: 'Hook', inspIdea: 'Idea', inspCraft: 'Borrow: {text}', inspWhy: 'Why it lands',
        inspBasis: 'Based on: {basis}', inspBasisMeta: 'title', inspBasisAsr: 'speech', inspBasisFrames: 'frames',
        inspSeek: 'Seek to {time}', inspNoVideo: 'Not downloaded yet.', inspDetail: 'Inspiration',
        inspPet: 'Pet', inspSourceOpen: 'Open original',
        xSync: 'Sync X', xSyncTitle: 'Sync X likes and bookmarks', xSyncHint: 'Reads video metadata from your local browser session. X passwords are never stored.',
        xSource: 'Source', xLikes: 'Likes', xBookmarks: 'Bookmarks', xHandle: 'X username', xHandlePlaceholder: '@yourname',
        xTheme: 'Theme', xThemePlaceholder: 'Cute pets (leave empty for all)', xLimit: 'Limit',
        xBrowser: 'Browser session', xBrowserNone: 'No browser selected', xBrowserValue: '{browser}', xOpenSettings: 'Open settings',
        xNeedBrowser: 'Choose a browser signed in to X in settings first.', xNeedTool: 'gallery-dl was not found. It can be installed automatically.',
        xStart: 'Start sync', xStarting: 'Starting…', xRunning: 'Syncing…', xRunningElapsed: 'Syncing… {seconds}s', xCancel: 'Cancel sync', xRecheck: 'Check again',
        xInstallTool: 'Auto-install gallery-dl', xInstallingTool: 'Auto-installing gallery-dl…', xInstallRetry: 'Retry installation',
        xInstalled: 'gallery-dl is installed. You can start syncing now.', xInstallFailed: 'Automatic installation failed. You can retry.',
        xInstallStepCheck: 'Checking the runtime environment…', xInstallStepBrew: 'Installing through Homebrew…',
        xInstallStepPython: 'Installing through Python…', xInstallStepDownload: 'Downloading gallery-dl…', xInstallStepVerify: 'Verifying the installation…',
        xLast: 'Last sync · {time} · {videos} videos', xLastAdded: '{added} added', xLastNoNew: 'No new videos',
        xCandidateCount: '{total} total · {pending} to pick', xCountFound: '{count} found',
        xStatusFilter: 'Candidate status', xStatusPending: 'To pick {count}', xStatusImported: 'Added {count}', xStatusIgnored: 'Ignored {count}',
        xMatchFilter: 'Theme match', xFilterTheme: 'Matches {count}', xFilterAll: 'All {count}', xSearch: 'Search text, author or tags',
        xMatched: 'Match', xNew: 'New', xSensitive: 'Sensitive', xStateImported: 'Added', xStateIgnored: 'Ignored',
        xNoCandidates: 'No candidates yet. Click Start sync to read your X likes or bookmarks.',
        xSyncingEmpty: 'Syncing {source}… The first sync may take a while; videos will appear here when it finishes.',
        xLegacyEmpty: 'The last sync read {videos} videos, but this list is empty. Sync again to show them.',
        xSyncedNoVideos: 'Scanned {fetched} posts and found no videos this time.',
        xAllProcessed: 'All videos in this group have been handled.', xAllProcessedHint: 'Added {imported} · ignored {ignored}',
        xMatchedEmpty: 'No videos to pick match "{theme}".', xMatchedEmptyHint: '{pending} videos are waiting to pick.',
        xNoMatchSearch: 'No videos match "{query}".',
        xImportedEmpty: 'No videos have been added to the inspiration library yet.', xImportedEmptyHint: 'Pick videos under To pick and click Analyze selected; they stay listed here.',
        xIgnoredEmpty: 'No ignored videos.', xIgnoredEmptyHint: 'Ignored videos stay here and can be restored anytime.',
        xResync: 'Sync again', xViewPending: 'View to pick', xViewImported: 'View added', xViewIgnored: 'View ignored',
        xViewAllPending: 'View all to pick', xClearSearch: 'Clear search', xNoText: '(No text)', xOpenPost: 'Open post',
        xSelectAll: 'Select shown', xSelectNone: 'Clear shown selection', xSelected: '{count}/{max} selected',
        xSelectedHidden: '{count} outside this filter', xSelectLimit: 'Analyze up to 50 videos at a time.',
        xSelectLimitReached: 'Up to 50 videos at a time; the first 50 were selected.',
        xLoadMore: 'Load more ({count} remaining)',
        xAnalyze: 'Analyze selected', xAnalyzeCount: 'Analyze selected {count}', xAnalyzing: 'Adding…',
        xClearSelection: 'Clear selection', xIgnoreSelected: 'Ignore selected', xRestore: 'Restore', xRestoreAll: 'Restore all',
        xIgnoredToast: 'Ignored {count}; restore them under Ignored.', xRestoredToast: 'Restored {count} to pick.',
        xImported: 'Added {count}; download and analysis started', xImportedSkipped: 'Added {count}, {skipped} already in the library',
        xAllSkipped: 'These videos are already in the library', xSyncFailed: 'This X sync did not finish. Try again later.',
        'error.INSPIRATION_NO_LINKS': 'No supported video link was found. X, Bilibili, YouTube, TikTok, Douyin, Xiaohongshu, Instagram and Reddit are supported.',
        'error.INSPIRATION_TOO_MANY': 'Import up to 50 links at a time.', 'error.INSPIRATION_LIMIT': 'The inspiration library holds 200 clips. Delete a few first.',
        'error.INSPIRATION_NOT_FOUND': 'This inspiration no longer exists.', 'error.INSPIRATION_INVALID': 'The model did not return usable inspiration. Try again.',
        'error.INSPIRATION_FAILED': 'This clip could not be analyzed. Try again.', 'error.INSPIRATION_TIMEOUT': 'The inspiration job timed out. Try again.',
        'error.INSPIRATION_INTERRUPTED': 'The last job was interrupted. Retry when ready.', 'error.DOWNLOAD_DIR_UNAVAILABLE': 'The download folder is not writable.',
        'error.X_SOURCE_INVALID': 'Choose likes or bookmarks.', 'error.X_HANDLE_INVALID': 'Enter a valid X username.',
        'error.X_LIMIT_INVALID': 'Choose a sync limit between 10 and 500.', 'error.X_BROWSER_REQUIRED': 'Choose a browser signed in to X in settings first.',
        'error.GALLERYDL_MISSING': 'gallery-dl was not found. Open Sync X to install it automatically.', 'error.X_SYNC_RUNNING': 'An X sync is already running.',
        'error.DEPENDENCY_UNSUPPORTED': 'This dependency cannot be installed automatically.', 'error.GALLERYDL_INSTALL_FAILED': 'Automatic gallery-dl installation failed. Try again.',
        'error.GALLERYDL_VERIFY_FAILED': 'gallery-dl could not start after installation. Try again.', 'error.GALLERYDL_TIMEOUT': 'Installing gallery-dl timed out. Try again.',
        'error.X_SYNC_FAILED': 'This X sync did not finish. Try again later.', 'error.X_AUTH_REQUIRED': 'The X session is missing or expired. Sign in to X in the browser again.',
        'error.X_RATE_LIMITED': 'X is limiting reads for now. Try again in a few minutes.', 'error.X_SYNC_TIMEOUT': 'The X sync timed out. Try again.',
        'error.X_SYNC_TOO_LARGE': 'This sync returned too much data. Try a smaller limit.', 'error.X_SYNC_CANCELLED': 'Sync cancelled.',
        'error.X_PARSE_FAILED': 'gallery-dl returned unreadable data. Update it and try again.', 'error.X_SELECTION_EMPTY': 'Select at least one video first.',
        'error.X_SELECTION_TOO_MANY': 'Analyze up to 50 videos at a time.', 'error.X_CANDIDATE_NOT_FOUND': 'These candidates are no longer in the list.',
        'error.X_TIMELINE_UNAVAILABLE': 'X did not return this timeline. Sign in, check that likes are visible, or try again later.'
      }
    }

    class ApiError extends Error {
      constructor(code, status) { super(code); this.code = code; this.status = status }
    }

    async function request(path, { method = 'GET', body, signal } = {}) {
      let response
      try {
        response = await fetch(`${API}${path}`, {
          method, credentials: 'same-origin', cache: 'no-store', signal,
          ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
        })
      } catch (error) {
        if (error?.name === 'AbortError') throw error
        throw new ApiError('NETWORK', 0)
      }
      let data = null
      try { data = await response.json() } catch {}
      if (!response.ok) throw new ApiError(data?.error?.code || 'UNAVAILABLE', response.status)
      return data
    }

    const number = value => Number(value).toLocaleString()
    const compact = value => value >= 100000000 ? `${(value / 100000000).toFixed(1)}亿`
      : value >= 10000 ? `${(value / 10000).toFixed(value >= 100000 ? 0 : 1)}万` : number(value)
    const ratioText = value => value >= 10 ? String(Math.round(value)) : value.toFixed(1)
    const clock = time => {
      const date = new Date(time)
      return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
    }
    const duration = seconds => seconds >= 3600
      ? `${Math.floor(seconds / 3600)}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
      : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
    const optionalText = (t, key) => {
      const text = t(key)
      return text === key ? undefined : text
    }
    const failureText = (t, code, fallback) => {
      const key = `error.${code}`
      const text = t(key)
      return text === key ? fallback || code : text
    }
    function rendersOf(data) {
      return data?.renders || data?.state?.renders || []
    }

    const STAGES = ['topic', 'reference', 'clip', 'package', 'published']
    const TARGETS = ['youtube', 'tiktok']
    const TARGET_NAMES = { youtube: 'YouTube', tiktok: 'TikTok' }
    const CHECK_KEYS = ['title', 'description', 'tags', 'aspect', 'duration', 'source', 'transform', 'cover', 'license']
    const COVER_SHARES = [0.15, 0.4, 0.65, 0.9]
    const LINK_HOSTS = {
      youtube: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
      tiktok: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com']
    }
    const idList = value => Array.isArray(value) ? value.filter(id => typeof id === 'string' && id) : []
    const targetsOf = project => idList(project?.targets).filter(id => TARGETS.includes(id))

    /** `/state` gains `projects` in 0.7.0; older services simply have none. */
    function projectList(data) {
      return Array.isArray(data?.projects) ? data.projects.filter(project => project && typeof project.id === 'string') : []
    }

    /** Prefer the service-derived stage; fall back to the same rule locally so a bare record still reads right. */
    function projectStage(project, data) {
      if (STAGES.includes(project?.stage)) return project.stage
      const links = project?.publish?.links
      if (links?.youtube || links?.tiktok) return 'published'
      const renderIds = idList(project?.renderIds)
      const downloadIds = idList(project?.downloadIds)
      if (rendersOf(data).some(item => renderIds.includes(item.id) && item.status === 'done')) return 'package'
      if ((data?.downloads || []).some(item => downloadIds.includes(item.id) && item.status === 'done')) return 'clip'
      return downloadIds.length ? 'reference' : 'topic'
    }

    function projectsOfStage(data, wanted) {
      return projectList(data).filter(item => !wanted || projectStage(item, data) === wanted)
    }

    function projectHas(project, item) {
      if (!project || !item) return false
      const downloads = idList(project.downloadIds)
      if (item.kind === 'source') return downloads.includes(item.id)
      return idList(project.renderIds).includes(item.id) || Boolean(item.downloadId && downloads.includes(item.downloadId))
    }

    const aspectOf = (item, record) => {
      const value = item?.aspect || record?.aspect
      return value === '9:16' || value === '16:9' ? value : null
    }

    /** Four cover frames at 15/40/65/90% of the re-cut, kept at least a second apart. */
    function coverMoments(total) {
      if (!(Number(total) > 0)) return []
      const moments = []
      for (const share of COVER_SHARES) {
        let at = Math.round(share * total * 100) / 100
        if (moments.length && at - moments[moments.length - 1] < 1) at = Math.round((moments[moments.length - 1] + 1) * 100) / 100
        if (at > total) break
        moments.push(at)
      }
      return moments
    }

    function linkAllowed(platform, value) {
      try {
        const url = new URL(String(value || '').trim())
        return url.protocol === 'https:' && (LINK_HOSTS[platform] || []).includes(url.hostname.toLowerCase())
      } catch { return false }
    }

    /** The slice of a topic-center row a project keeps as its origin. */
    function topicSeed(topic) {
      if (!topic) return null
      const reps = Array.isArray(topic.representative) ? topic.representative : []
      const coverage = topic.coverage && typeof topic.coverage === 'object' ? Object.keys(topic.coverage).filter(key => topic.coverage[key]) : []
      const platforms = [...new Set([...coverage, ...reps.map(item => String(item?.platform || '').toLowerCase()).filter(Boolean)])].slice(0, 6)
      const url = reps.map(item => item?.url).find(value => typeof value === 'string' && /^https:\/\//i.test(value))
      return {
        ...(topic.id ? { id: String(topic.id) } : {}),
        title: String(topic.title || '').slice(0, 200), why: String(topic.why || '').slice(0, 600),
        platforms, ...(url ? { url } : {})
      }
    }

    const EFFECT_ORDER = ['clean', 'jump', 'decimate', 'sweep']
    const EFFECT_SPEC = {
      clean: [
        { key: 'threshold', min: 20, max: 60, step: 1, integer: true, value: 35 },
        { key: 'minSilence', min: 0.1, max: 3, step: 0.1, value: 0.4 },
        { key: 'padding', min: 0, max: 0.5, step: 0.01, value: 0.12 }
      ],
      jump: [
        { key: 'every', min: 1, max: 10, step: 1, integer: true, value: 3 },
        { key: 'drop', min: 0.2, max: 2, step: 0.1, below: 'every', value: 0.6 }
      ],
      decimate: [
        { key: 'fps', min: 5, max: 30, step: 1, integer: true, value: 12 }
      ],
      sweep: [
        { key: 'period', min: 2, max: 12, step: 0.5, value: 4 },
        { key: 'intensity', min: 0.1, max: 1, step: 0.05, value: 0.55 },
        { key: 'slope', min: 0, max: 2, step: 0.05, value: 0.78 },
        { key: 'warmth', min: 0, max: 1, step: 0.05, value: 0.85 }
      ]
    }
    const effectLabel = (t, type) => {
      const text = t(`effect.${type}`)
      return text === `effect.${type}` ? type : text
    }
    const paramProblem = (value, field, own) => {
      if (String(value).trim() === '') return 'range'
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return 'range'
      if (field.integer && !Number.isInteger(numeric)) return 'integer'
      if (numeric < field.min || numeric > field.max) return 'range'
      if (field.below) {
        const limit = Number(own[field.below])
        if (Number.isFinite(limit) && numeric >= limit) return 'below'
      }
      return null
    }
    const paramProblemText = (t, problem, field) => problem === 'integer' ? t('recut.integer')
      : problem === 'below' ? t('recut.dropBelow')
        : t('recut.range', { min: field.min, max: field.max })

    const ICONS = {
      radar: 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12l6-6',
      play: 'M8 5v14l11-7z',
      plus: 'M12 5v14M5 12h14',
      gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1l2-1.6-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-5L9 5.9a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L5 11a7 7 0 0 0 0 2l-2 1.6 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.5 2.9h5l.5-2.9a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.6c.1-.3.1-.7.1-1z',
      download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 19h16',
      spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',
      close: 'M6 6l12 12M18 6 6 18',
      refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
      external: 'M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
      link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      search: 'M20 20l-4.2-4.2M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0z',
      user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0',
      scissors: 'M8.1 8.1 20 20M8.1 15.9 20 4M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
      film: 'M5.5 5h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7.5 5v14M16.5 5v14M3.5 9h4M3.5 15h4M16.5 9h4M16.5 15h4',
      folder: 'M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10z',
      wave: 'M3 12h2l1.5-4 2 8L10 8l2 10 2-12 2 8 1.5-2H21',
      layers: 'M12 3.8l8 4.2-8 4.2-8-4.2 8-4.2zM4 12l8 4.2 8-4.2M4 16.2l8 4.2 8-4.2',
      wand: 'M4 20L15 9M13.5 4.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2zM18.5 13l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5.5-1.5z',
      pause: 'M9 5.5v13M15 5.5v13',
      alert: 'M12 4.5l8.5 15h-17l8.5-15zM12 9.5v4.5M12 17h.01',
      check: 'M5 12.5l4.5 4.5L19 7.5',
      chevron: 'M6 9.5l6 6 6-6',
      grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
      trash: 'M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12M10 11v4M14 11v4',
      copy: 'M9 9h10v10H9zM5 15V5h10',
      doc: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h6M10 16h6',
      dots: 'M6 12h.01M12 12h.01M18 12h.01',
      send: 'M4 12l16-8-6 16-3-6-7-2z',
      heart: 'M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.7-7 10-7 10z',
      bookmark: 'M7 4h10v16l-5-3-5 3z',
      paw: 'M12 13.6c-2.5 0-4.8 1.9-4.8 4.2 0 1.4 1.1 2 2.4 2 .9 0 1.6-.4 2.4-.4s1.5.4 2.4.4c1.3 0 2.4-.6 2.4-2 0-2.3-2.3-4.2-4.8-4.2zM6.7 9.7c.9-.4 1.3-1.6.9-2.7s-1.6-1.9-2.5-1.5-1.3 1.6-.9 2.7 1.6 1.9 2.5 1.5zM10.2 8.3c1 .2 2-.6 2.2-1.8s-.4-2.3-1.4-2.5-2 .6-2.2 1.8.4 2.3 1.4 2.5zM13.8 8.3c1-.2 1.8-1.3 1.4-2.5s-1.2-2-2.2-1.8-1.6 1.3-1.4 2.5 1.2 2 2.2 1.8zM17.3 9.7c.9.4 2.1 0 2.5-1.5s-.4-2.4-1.3-2.8-2 .3-2.5 1.5-.4 2.4 1.3 2.8z'
    }
    const Icon = ({ name, size = 16 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true'
    }, h('path', { d: ICONS[name] || ICONS.radar }))

    function useLocaleCode(ctx) {
      const subscribe = useCallback(listener => ctx?.locale?.subscribe?.(listener) || (() => {}), [ctx])
      const read = useCallback(() => ctx?.locale?.getSnapshot?.()?.active || 'zh', [ctx])
      return useSyncExternalStore(subscribe, read, read)
    }

    function useWorkbenchSnapshot(service) {
      return useSyncExternalStore(useCallback(listener => service.subscribe(listener), [service]), service.getSnapshot)
    }

    function useBoard() {
      const [view, setView] = useState(EMPTY)
      const alive = useRef(true)
      const load = useCallback(async (silent = false) => {
        if (!silent) setView(current => ({ ...current, error: null }))
        try {
          const data = await request('/state')
          if (alive.current) setView({ ready: true, data, error: null })
        } catch (error) {
          if (alive.current) setView(current => ({ ...current, ready: true, error: error.code }))
        }
      }, [])
      useEffect(() => {
        alive.current = true
        void load()
        return () => { alive.current = false }
      }, [load])
      const busy = Boolean(view.data?.runner?.active || view.data?.state?.runs?.some(run => run.status === 'running'))
      const downloading = Boolean(view.data?.downloads?.some(item => item.status === 'queued' || item.status === 'running'))
      const rendering = Boolean(rendersOf(view.data).some(item => item.status === 'queued' || item.status === 'running'))
      useEffect(() => {
        if (!busy && !downloading && !rendering) return
        const timer = setInterval(() => { void load(true) }, 2500)
        return () => clearInterval(timer)
      }, [busy, downloading, rendering, load])
      const patch = useCallback(update => setView(current => current.data
        ? { ...current, data: { ...current.data, ...(typeof update === 'function' ? update(current.data) : update) } }
        : current), [])
      return { view, load, patch, busy, downloading, rendering }
    }

    function Toast({ toast }) {
      if (!toast) return null
      return h('div', { className: 'vw-toast', role: 'status' }, toast)
    }

    const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

    function Dialog({ title, closeLabel, onClose, children, wide, tall, initialFocus, className }) {
      const ref = useRef(null)
      const close = useRef(onClose)
      close.current = onClose
      useEffect(() => {
        const previous = document.activeElement
        const onKey = event => {
          if (event.key === 'Escape') { event.stopPropagation(); close.current(); return }
          if (event.key !== 'Tab' || !ref.current) return
          const items = [...ref.current.querySelectorAll(FOCUSABLE)]
          if (!items.length) { event.preventDefault(); ref.current.focus(); return }
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last.focus() }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
        }
        window.addEventListener('keydown', onKey)
        if (ref.current && !ref.current.contains(document.activeElement)) {
          const target = initialFocus?.current || ref.current.querySelector(FOCUSABLE) || ref.current
          target.focus()
        }
        return () => {
          window.removeEventListener('keydown', onKey)
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus()
        }
      }, [])
      return h('div', { className: 'vw-scrim', onMouseDown: event => { if (event.target === event.currentTarget) onClose() } },
        h('div', { className: `vw-dialog${wide ? ' vw-wide' : ''}${tall ? ' vw-tall' : ''}${className ? ` ${className}` : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1, ref, 'data-dsh-no-drag': '' },
          h('header', null, h('h2', null, title), h('button', { className: 'vw-icon', onClick: onClose, 'aria-label': closeLabel }, h(Icon, { name: 'close' }))),
          children))
    }

    function Field({ label, children, wide }) {
      return h('label', { className: `vw-field${wide ? ' vw-span' : ''}` }, h('span', null, label), children)
    }

    function Fold({ title, count, open, onToggle, children }) {
      return h('section', { className: `vw-fold${open ? ' vw-fold-open' : ''}` },
        h('button', { type: 'button', className: 'vw-fold-head', 'aria-expanded': open ? 'true' : 'false', onClick: onToggle },
          h(Icon, { name: 'chevron', size: 14 }),
          h('b', null, title),
          count ? h('span', { className: 'vw-fold-count' }, String(count)) : null),
        open ? h('div', { className: 'vw-fold-body' }, children) : null)
    }

    /** Keeps the unit inside the control but out of the posted value. */
    function Unit({ unit, children }) {
      return h('span', { className: 'vw-unit' }, children, h('i', null, unit))
    }

    function UnitField({ label, unit, children, wide }) {
      return h('label', { className: `vw-field${wide ? ' vw-span' : ''}` },
        h('span', null, label),
        h(Unit, { unit }, children))
    }

    /** Few-option enums read faster as a segmented control than a dropdown. */
    function Seg({ label, value, options, onChange, grid }) {
      return h('div', { className: `vw-seg${grid ? ' vw-seg-grid' : ''}`, role: 'group', 'aria-label': label },
        options.map(([key, text]) => h('button', {
          key, type: 'button', 'aria-pressed': String(value) === String(key) ? 'true' : 'false',
          onClick: () => onChange(String(key))
        }, text)))
    }

    function SwitchRow({ t, label, checked, onChange }) {
      return h('label', { className: 'vw-switch-row vw-span' },
        h('span', null, label),
        h('span', { className: 'vw-switch-side' },
          h('span', { className: 'vw-switch-state' }, t(checked ? 'switchOn' : 'switchOff')),
          h('input', { type: 'checkbox', role: 'switch', checked, onChange: event => onChange(event.target.checked) })))
    }

    function Select({ children, ...props }) {
      return h('span', { className: 'vw-select' },
        h('select', props, children),
        h(Icon, { name: 'chevron', size: 13 }))
    }

    const rateValue = value => {
      const number = Number(value)
      if (!Number.isFinite(number)) return 0
      return Math.round(Math.min(100, Math.max(0, number)) * 100) / 10000
    }

    function WatchForm({ t, watch, onSave, onDelete, onClose, busy }) {
      const [form, setForm] = useState(() => ({
        name: watch?.name || '', keywords: (watch?.keywords || []).join(', '), minPlay: watch?.minPlay ?? 10000,
        kind: watch?.kind || 'keyword', channel: watch?.channel || null, channelQuery: watch?.channel?.name || '',
        channelBusy: false, channelError: null,
        maxFans: watch?.maxFans ?? 50000, days: watch?.days ?? 7, tags: (watch?.tags || []).join(', '), tagMode: watch?.tagMode || 'any',
        exclude: (watch?.exclude || []).join(', '), pages: watch?.pages ?? 2,
        minEngagement: watch?.minEngagement ? watch.minEngagement * 100 : 0,
        minFavoriteRate: watch?.minFavoriteRate ? watch.minFavoriteRate * 100 : 0,
        minPlayFan: watch?.minPlayFan ?? 0, minDuration: watch?.minDuration ?? 0, maxDuration: watch?.maxDuration ?? 0,
        copyright: watch?.copyright || 'any', minFans: watch?.minFans ?? 0, excludeOrg: watch?.excludeOrg === true,
        maxAgeHours: watch?.maxAgeHours ?? 0, seenMode: watch?.seenMode || 'show',
        scheduleEnabled: watch?.schedule?.enabled === true,
        scheduleMode: watch?.schedule?.mode ?? 'daily',
        scheduleTime: watch?.schedule?.time ?? '09:00',
        scheduleInterval: watch?.schedule?.intervalMinutes ?? 120
      }))
      const [open, setOpen] = useState({ basic: true, content: false, audience: false })
      const [error, setError] = useState(null)
      const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
      const flip = key => setOpen(current => ({ ...current, [key]: !current[key] }))
      const updatePlan = (key, value) => setForm(current => ({ ...current, [key]: value, scheduleEnabled: true }))
      const enablePlan = () => setForm(current => current.scheduleEnabled ? current : { ...current, scheduleEnabled: true })
      const byKind = form.kind !== 'channel'
      const counts = {
        basic: [form.minPlay > 0, form.maxFans > 0, form.minFans > 0, byKind && form.tags.trim() !== '', byKind && form.exclude.trim() !== '', form.scheduleEnabled].filter(Boolean).length,
        content: [form.minEngagement > 0, form.minFavoriteRate > 0, form.minPlayFan > 0, form.minDuration > 0, form.maxDuration > 0, form.copyright !== 'any'].filter(Boolean).length,
        audience: [form.excludeOrg, form.maxAgeHours > 0, form.seenMode === 'skip'].filter(Boolean).length
      }
      const split = value => value.split(/[,，、\n]/).map(part => part.trim()).filter(Boolean)
      const number = (value, maximum = 1e10) => Math.max(0, Math.min(maximum, Math.round(Number(value) || 0)))
      const intervalLabel = minutes => minutes % 60 === 0 ? t('everyHours', { n: minutes / 60 }) : t('everyMinutes', { n: minutes })
      return h(Dialog, { title: watch ? t('editWatch') : t('addWatch'), closeLabel: t('close'), onClose, tall: true, wide: true },
        h('form', { className: 'vw-form vw-form-tall', onSubmit: async event => {
          event.preventDefault()
          setError(null)
          const minDuration = number(form.minDuration, 86400)
          const maxDuration = number(form.maxDuration, 86400)
          const minFans = number(form.minFans)
          const maxFans = number(form.maxFans)
          if ((maxDuration && maxDuration < minDuration) || (minFans && maxFans && maxFans < minFans)) { setError('WATCH_INVALID'); return }
          const keywords = split(form.keywords)
          if (byKind && !keywords.length) { setError('WATCH_KEYWORDS_REQUIRED'); return }
          if (!byKind && !form.channel) { setError('WATCH_CHANNEL_REQUIRED'); return }
          try {
            await onSave({
              name: form.name, kind: form.kind, keywords, channel: form.kind === 'channel' ? form.channel : null,
              minPlay: number(form.minPlay),
              maxFans, days: Number(form.days), tags: byKind ? split(form.tags) : [], tagMode: form.tagMode,
              exclude: byKind ? split(form.exclude) : [], pages: Number(form.pages),
              minEngagement: rateValue(form.minEngagement), minFavoriteRate: rateValue(form.minFavoriteRate),
              minPlayFan: number(form.minPlayFan, 100000), minDuration, maxDuration,
              copyright: form.copyright, minFans, excludeOrg: form.excludeOrg,
              maxAgeHours: number(form.maxAgeHours, 720), seenMode: form.seenMode,
              schedule: {
                enabled: form.scheduleEnabled, mode: form.scheduleMode,
                time: form.scheduleTime, intervalMinutes: Number(form.scheduleInterval)
              }
            })
          } catch (failure) { setError(failure.code) }
        } },
        h('div', { className: 'vw-form-scroll' },
          h(Fold, { title: t('watch.basic'), count: counts.basic, open: open.basic, onToggle: () => flip('basic') },
            h(Field, { label: t('watchKind'), wide: true },
              h(Seg, {
                label: t('watchKind'), value: form.kind, onChange: value => update('kind', value),
                options: [['keyword', t('kindKeyword')], ['channel', t('kindChannel')]]
              })),
            h(Field, { label: t('name'), wide: true }, h('input', { value: form.name, maxLength: 40, onChange: event => update('name', event.target.value) })),
            byKind ? h(Field, { label: t('keywords'), wide: true }, h('textarea', {
              rows: 2, value: form.keywords, placeholder: t('kwPlaceholder'),
              ref: node => { if (node && !node.dataset.focused) { node.dataset.focused = '1'; node.focus({ preventScroll: true }) } },
              onChange: event => update('keywords', event.target.value)
            })) : null,
            h(Field, { label: t('minPlay') },
              h(Unit, { unit: t('unitTimes') }, h('input', { type: 'number', min: 0, step: 1000, value: form.minPlay, onChange: event => update('minPlay', event.target.value) }))),
            h(Field, { label: t('fansRange') },
              h('div', { className: 'vw-pair' },
                h(Unit, { unit: t('fansMin') }, h('input', { type: 'number', min: 0, step: 1000, value: form.minFans, onChange: event => update('minFans', event.target.value) })),
                h('span', { className: 'vw-dash' }, '–'),
                h(Unit, { unit: t('fansMax') }, h('input', { type: 'number', min: 0, step: 1000, value: form.maxFans, onChange: event => update('maxFans', event.target.value) })))),
            h(Field, { label: t('days') },
              h(Seg, {
                label: t('days'), value: form.days, onChange: value => update('days', value),
                options: DAY_OPTIONS.map(day => [day, t('days7', { n: day })])
              })),
            h(Field, { label: t(form.kind === 'channel' ? 'channelPages' : 'pages') },
              h(Seg, {
                label: t(form.kind === 'channel' ? 'channelPages' : 'pages'), value: form.pages, onChange: value => update('pages', value),
                options: [1, 2, 3, 4, 5].map(page => [page, String(page)])
              })),
            h('div', { className: 'vw-span vw-schedule-field' },
              h(SwitchRow, { t, label: t('scanSchedule'), checked: form.scheduleEnabled, onChange: value => update('scheduleEnabled', value) }),
              h(Field, { label: t('scanMode') },
                h(Seg, {
                  label: t('scanMode'), value: form.scheduleMode, onChange: value => updatePlan('scheduleMode', value),
                  options: [['daily', t('scheduleDaily')], ['interval', t('scheduleInterval')]]
                })),
              form.scheduleMode === 'daily'
                ? h(Field, { label: t('time') },
                  h('input', { type: 'time', value: form.scheduleTime, onFocus: enablePlan, onChange: event => updatePlan('scheduleTime', event.target.value) }))
                : h(Field, { label: t('scanInterval') },
                  h(Seg, {
                    label: t('scanInterval'), value: Number(form.scheduleInterval), grid: true, onChange: value => updatePlan('scheduleInterval', value),
                    options: [30, 60, 120, 180, 360, 720, 1440].map(minutes => [minutes, intervalLabel(minutes)])
                  })),
              h('p', { className: 'vw-note' }, t('scanScheduleHint'))),
            byKind ? h(Field, { label: t('tags'), wide: true },
              h('div', { className: 'vw-inline' },
                h('input', { value: form.tags, placeholder: t('tagPlaceholder'), onChange: event => update('tags', event.target.value) }),
                h(Seg, {
                  label: t('tagMode'), value: form.tagMode, onChange: value => update('tagMode', value),
                  options: [['any', t('tagAny')], ['all', t('tagAll')]]
                }))) : null,
            byKind ? h(Field, { label: t('exclude'), wide: true }, h('input', { value: form.exclude, onChange: event => update('exclude', event.target.value) })) : null,
            form.kind === 'channel' ? h('div', { className: 'vw-span vw-channel-field' },
              form.channel
                ? h('div', { className: 'vw-channel-picked' },
                  h('b', null, t('channelFound', { name: form.channel.name, fans: Number(form.channel.fans || 0).toLocaleString('zh-CN') })),
                  h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => setForm(current => ({ ...current, channel: null, channelQuery: '' })) }, t('channelChange')))
                : h('div', { className: 'vw-inline' },
                  h('input', {
                    value: form.channelQuery, maxLength: 40, placeholder: t('channelPlaceholder'), 'aria-label': t('channelPlaceholder'),
                    onChange: event => setForm(current => ({ ...current, channelQuery: event.target.value, channelError: null }))
                  }),
                  h('button', { type: 'button', className: 'vw-soft', disabled: form.channelBusy || !form.channelQuery.trim(), onClick: async () => {
                    const query = form.channelQuery.trim()
                    if (!query) return
                    setForm(current => ({ ...current, channelBusy: true, channelError: null }))
                    try {
                      const channel = await request(`/channel?name=${encodeURIComponent(query)}`)
                      setForm(current => ({ ...current, channel, channelBusy: false }))
                    } catch (failure) {
                      setForm(current => ({ ...current, channelBusy: false, channelError: failure?.code === 'CHANNEL_NOT_FOUND' ? 'CHANNEL_NOT_FOUND' : failure?.code || 'UNAVAILABLE' }))
                    }
                  } }, t('channelFind'))),
              form.channelError ? h('p', { className: 'vw-note vw-warn', role: 'alert' }, form.channelError === 'CHANNEL_NOT_FOUND' ? t('channelMissing') : failureText(t, form.channelError, t('channelMissing'))) : null) : null),
          h(Fold, { title: t('watch.content'), count: counts.content, open: open.content, onToggle: () => flip('content') },
            h(UnitField, { label: t('minEngagement'), unit: t('unitPercent') }, h('input', { type: 'number', min: 0, max: 100, step: 0.5, value: form.minEngagement, onChange: event => update('minEngagement', event.target.value) })),
            h(UnitField, { label: t('minFavoriteRate'), unit: t('unitPercent') }, h('input', { type: 'number', min: 0, max: 100, step: 0.5, value: form.minFavoriteRate, onChange: event => update('minFavoriteRate', event.target.value) })),
            h(UnitField, { label: t('minPlayFan'), unit: '×' }, h('input', { type: 'number', min: 0, step: 1, value: form.minPlayFan, onChange: event => update('minPlayFan', event.target.value) })),
            h(Field, { label: t('shape') },
              h(Seg, {
                label: t('shape'), value: form.copyright, onChange: value => update('copyright', value),
                options: [['any', t('shape.any')], ['original', t('shape.original')], ['repost', t('shape.repost')]]
              })),
            h(UnitField, { label: t('minDuration'), unit: t('unitSeconds') }, h('input', { type: 'number', min: 0, step: 5, value: form.minDuration, onChange: event => update('minDuration', event.target.value) })),
            h(UnitField, { label: t('maxDuration'), unit: t('unitSeconds') }, h('input', { type: 'number', min: 0, step: 5, value: form.maxDuration, onChange: event => update('maxDuration', event.target.value) }))),
          h(Fold, { title: t('watch.audience'), count: counts.audience, open: open.audience, onToggle: () => flip('audience') },
            h(UnitField, { label: t('maxAgeHours'), unit: t('unitHours') }, h('input', { type: 'number', min: 0, max: 720, step: 1, value: form.maxAgeHours, onChange: event => update('maxAgeHours', event.target.value) })),
            h(Field, { label: t('seenMode') },
              h(Seg, {
                label: t('seenMode'), value: form.seenMode, onChange: value => update('seenMode', value),
                options: [['show', t('seen.show')], ['skip', t('seen.skip')]]
              })),
            h(SwitchRow, { t, label: t('excludeOrg'), checked: form.excludeOrg, onChange: value => update('excludeOrg', value) }))),
        error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('saveFailed'))) : null,
        h('footer', null,
          watch ? h('button', { type: 'button', className: 'vw-danger', onClick: () => { if (window.confirm(t('confirmDelete'))) void onDelete() }, disabled: busy }, t('delete')) : null,
          h('span', { className: 'vw-grow' }),
          h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
          h('button', { type: 'submit', className: 'vw-primary', disabled: busy }, t('save')))))
    }

    const CROSS_LABELS = { x: 'X', youtube: 'YouTube', tiktok: 'TikTok', reddit: 'Reddit' }
    const CROSS_LINKS = { signup: 'https://monid.ai', keys: 'https://app.monid.ai/access/api-keys' }

    /** Shared 万/亿 formatting; `precise` keeps one decimal for reading/save totals. */
    function crossNumber(value, { space = true, precise = false } = {}) {
      if (!Number.isFinite(value) || value < 0) return ''
      const gap = space ? ' ' : ''
      if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(1)}${gap}亿`
      if (value >= 10_000) {
        const digits = precise ? 1 : value >= 1_000_000 ? 0 : 1
        const scaled = (value / 10_000).toFixed(digits)
        return `${precise ? scaled.replace(/\.0$/, '') : scaled}${gap}万`
      }
      return String(Math.round(value))
    }

    /** Key entry lives in settings, but the benchmark panel can send people straight here. */
    function MonidField({ t, id }) {
      const [state, setState] = useState({ ready: false, monid: false, ytdlp: false })
      const [key, setKey] = useState('')
      const [status, setStatus] = useState(null)
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState(false)
      const alive = useRef(true)
      useEffect(() => {
        alive.current = true
        request('/cross/status')
          .then(reply => { if (alive.current) setState({ ready: true, monid: Boolean(reply?.monid), ytdlp: Boolean(reply?.ytdlp), quota: reply?.quota }) })
          .catch(() => { if (alive.current) setState(current => ({ ...current, ready: true })) })
        return () => { alive.current = false }
      }, [])
      const save = async () => {
        const trimmed = key.trim()
        if (!trimmed) return
        setBusy(true)
        setError(null)
        try {
          const reply = await request('/cross/key', { method: 'POST', body: { key: trimmed } })
          if (!alive.current) return
          setState(current => ({ ...current, ready: true, monid: Boolean(reply?.monid) }))
          setKey('')
          setStatus('saved')
        } catch (failure) { if (alive.current) setError(failure?.code || 'CROSS_KEY_INVALID') } finally { if (alive.current) setBusy(false) }
      }
      const clear = async () => {
        setBusy(true)
        setError(null)
        try {
          const reply = await request('/cross/key', { method: 'DELETE' })
          if (!alive.current) return
          setState(current => ({ ...current, monid: Boolean(reply?.monid) }))
          setStatus('cleared')
        } catch (failure) { if (alive.current) setError(failure?.code || 'CROSS_FAILED') } finally { if (alive.current) setBusy(false) }
      }
      const badge = !state.ready ? t('monidChecking') : state.monid ? t('monidSaved') : t('monidNotSet')
      return h('section', { className: `vw-monid${state.monid ? ' vw-monid-on' : ''}`, 'aria-labelledby': id },
        h('header', { className: 'vw-monid-head' },
          h('h3', { id }, t('monid')),
          h('span', { className: 'vw-tag', 'data-on': state.monid ? 'true' : 'false' }, badge),
          h('span', { className: 'vw-grow' }),
          h('a', { className: 'vw-monid-link', href: CROSS_LINKS.signup, target: '_blank', rel: 'noreferrer noopener' }, t('monidSignup'), h(Icon, { name: 'external', size: 12 })),
          h('a', { className: 'vw-monid-link', href: CROSS_LINKS.keys, target: '_blank', rel: 'noreferrer noopener' }, t('monidKeys'), h(Icon, { name: 'external', size: 12 }))),
        h('p', { className: 'vw-note' }, t('monidHint')),
        h('div', { className: 'vw-monid-row' },
          h('input', {
            type: 'password', value: key, autoComplete: 'off', spellCheck: false, maxLength: 200,
            placeholder: t('monidKeyPlaceholder'), 'aria-label': t('monidKey'),
            onChange: event => { setKey(event.target.value); setStatus(null) },
            onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); void save() } }
          }),
          h('span', { className: 'vw-monid-actions' },
            h('button', { type: 'button', className: 'vw-primary', disabled: busy || !key.trim(), onClick: save }, t('monidSave')),
            state.monid ? h('button', { type: 'button', className: 'vw-ghost', disabled: busy, onClick: clear }, t('monidClear')) : null)),
        h('p', { className: 'vw-note' }, `${t('monidOnlyKey')} ${t('monidOptional')}`),
        h('p', { className: 'vw-note' }, t('monidFree')),
        status === 'saved' ? h('p', { className: 'vw-note vw-ok', role: 'status' }, t('monidSaved')) : null,
        status === 'cleared' ? h('p', { className: 'vw-note vw-ok', role: 'status' }, t('monidCleared')) : null,
        error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('monidSave'))) : null)
    }

    function Settings({ t, ctx, data, onSave, onClose }) {
      const [dir, setDir] = useState(data.settings.downloadDir || '')
      const [browser, setBrowser] = useState(data.settings.browserCookies || 'none')
      const [pageFallback, setPageFallback] = useState(Boolean(data.settings.pageFallback))
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState(false)
      const choose = async () => {
        try {
          const path = await ctx.uiWorkspace.pickDirectory()
          if (path) setDir(path)
        } catch { setError('DOWNLOAD_DIR_INVALID') }
      }
      const tools = data.tools || {}
      return h(Dialog, { title: t('settings'), closeLabel: t('close'), onClose },
        h('div', { className: 'vw-form' },
          h(Field, { label: t('dir') }, h('div', { className: 'vw-path' },
            h('input', { value: dir, readOnly: true, onClick: choose }),
            h('button', { type: 'button', className: 'vw-soft', onClick: choose }, h(Icon, { name: 'folder', size: 14 }), t('chooseDir')))),
          h(Field, { label: t('browser') }, h(Select, { value: browser, onChange: event => setBrowser(event.target.value) },
            BROWSERS.map(name => h('option', { key: name, value: name }, name === 'none' ? t('browserNone') : name)))),
          h('label', { className: 'vw-switch-row' }, h('span', null, t('pageFallback')),
            h('input', { type: 'checkbox', role: 'switch', checked: pageFallback, onChange: event => setPageFallback(event.target.checked) })),
          h('p', { className: 'vw-note' }, tools.ytDlp && tools.ffmpeg
            ? t('toolsOk')
            : t('toolsMissing', { name: [!tools.ytDlp ? 'yt-dlp' : null, !tools.ffmpeg ? 'ffmpeg' : null].filter(Boolean).join(', ') })),
          h(MonidField, { t, id: 'vw-monid-label' }),
          error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('saveFailed'))) : null,
          h('footer', null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
            h('button', { type: 'button', className: 'vw-primary', disabled: busy, onClick: async () => {
              setBusy(true)
              setError(null)
              try { await onSave({ downloadDir: dir || null, browserCookies: browser, pageFallback }) } catch (failure) { setError(failure.code) } finally { setBusy(false) }
            } }, t('save')))))
    }

    const QR_IMAGE = /^data:image\/gif;base64,[A-Za-z0-9+/=]+$/
    const AVATAR = /^https:\/\/[a-z0-9.-]+\.(hdslb|bilibili)\.com\//i

    function Avatar({ account, size = 28 }) {
      return account?.face && AVATAR.test(account.face)
        ? h('img', { className: 'vw-avatar', src: account.face, alt: '', width: size, height: size, referrerPolicy: 'no-referrer' })
        : h('span', { className: 'vw-avatar vw-avatar-empty', style: { width: size, height: size } }, h(Icon, { name: 'user', size: Math.round(size * 0.55) }))
    }

    function Accounts({ t, view, onChanged, onClose, notify }) {
      const [login, setLogin] = useState(null)
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState(null)
      const loginRef = useRef(null)
      loginRef.current = login
      const accounts = view?.accounts || []
      const platforms = view?.platforms || [{ id: 'bilibili', supported: true }]
      const polling = login && (login.status === 'waiting' || login.status === 'scanned') ? login.id : null

      const start = async platform => {
        setError(null)
        setBusy('login')
        try {
          const { login: created } = await request('/accounts/login/start', { method: 'POST', body: { platform } })
          setLogin(QR_IMAGE.test(created?.qr || '') ? created : null)
          if (!QR_IMAGE.test(created?.qr || '')) setError('LOGIN_FAILED')
        } catch (failure) { setError(failure.code) } finally { setBusy(null) }
      }

      useEffect(() => {
        if (!polling) return
        let live = true
        const timer = setInterval(async () => {
          try {
            const result = await request('/accounts/login/poll', { method: 'POST', body: { id: polling } })
            if (!live) return
            if (result.status === 'done') {
              setLogin(null)
              notify(t('signedIn', { name: result.account?.name || '' }))
              await onChanged()
            } else setLogin(current => current?.id === polling ? { ...current, status: result.status } : current)
          } catch (failure) {
            if (!live) return
            setLogin(current => current?.id === polling ? { ...current, status: 'expired' } : current)
            if (failure.code !== 'LOGIN_NOT_FOUND') setError(failure.code)
          }
        }, 2000)
        return () => { live = false; clearInterval(timer) }
      }, [polling])

      useEffect(() => () => {
        const pending = loginRef.current
        if (pending) void request('/accounts/login/cancel', { method: 'POST', body: { id: pending.id } }).catch(() => {})
      }, [])

      const act = async (path, account) => {
        setError(null)
        setBusy(account.id)
        try {
          await request(path, { method: 'POST', body: { id: account.id } })
          await onChanged()
        } catch (failure) { setError(failure.code) } finally { setBusy(null) }
      }

      const statusText = login?.status === 'scanned' ? t('scanned') : login?.status === 'expired' ? t('qrExpired') : t('scanHint')
      return h(Dialog, { title: t('accounts'), closeLabel: t('close'), onClose },
        h('div', { className: 'vw-form vw-accounts' },
          platforms.map(platform => {
            const own = accounts.filter(account => account.platform === platform.id)
            return h('section', { key: platform.id, className: 'vw-platform', 'data-platform': platform.id },
              h('header', null,
                h('h3', null, t(`platform.${platform.id}`)),
                h('span', { className: 'vw-grow' }),
                platform.supported
                  ? h('button', { type: 'button', className: 'vw-ghost', disabled: busy === 'login' || Boolean(polling), onClick: () => start(platform.id) }, h(Icon, { name: 'plus', size: 13 }), t('addAccount'))
                  : h('span', { className: 'vw-note' }, t('comingSoon'))),
              own.length ? h('ul', { className: 'vw-account-list' }, own.map(account => h('li', { key: account.id, 'data-account': account.id },
                h(Avatar, { account }),
                h('div', { className: 'vw-account-main' },
                  h('b', null, account.name),
                  h('span', { className: account.status === 'ok' ? 'vw-ok' : 'vw-bad' },
                    [account.status === 'ok' ? t('statusOk') : t('statusExpired'), account.level !== null ? `Lv${account.level}` : null, account.vip ? t('vip') : null].filter(Boolean).join(' · '))),
                account.active ? h('span', { className: 'vw-badge' }, t('current'))
                  : h('button', { type: 'button', className: 'vw-ghost', disabled: busy === account.id, onClick: () => act('/accounts/activate', account) }, t('setActive')),
                h('button', { type: 'button', className: 'vw-ghost', disabled: busy === account.id, onClick: () => act('/accounts/check', account) }, t('check')),
                h('button', { type: 'button', className: 'vw-danger', disabled: busy === account.id, onClick: () => { if (window.confirm(t('confirmRemove'))) void act('/accounts/remove', account) } }, t('remove'))))) : null,
              login && login.platform === platform.id ? h('div', { className: 'vw-qr', 'data-status': login.status },
                h('img', { src: login.qr, alt: t('scanHint'), width: 184, height: 184 }),
                h('p', { role: 'status' }, statusText),
                login.status === 'expired' ? h('button', { type: 'button', className: 'vw-ghost', onClick: () => start(platform.id) }, h(Icon, { name: 'refresh', size: 13 }), t('refreshQr')) : null) : null)
          }),
          error || view?.error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error || view.error, t('saveFailed'))) : null))
    }

    const folded = value => String(value || '').toLocaleLowerCase()

    function frequentTags(list) {
      const counts = new Map()
      for (const video of list) {
        for (const tag of new Set((video.tags || []).map(item => item.trim()).filter(Boolean))) {
          const key = folded(tag)
          const entry = counts.get(key) || { tag, count: 0 }
          entry.count++
          counts.set(key, entry)
        }
      }
      return [...counts.values()].filter(entry => entry.count >= 2).sort((left, right) => right.count - left.count).slice(0, 10)
    }

    function tagsAllow(video, filter) {
      if (!filter.size) return true
      const own = new Set((video.tags || []).map(folded))
      for (const [tag, state] of filter) {
        if (state === 'include' && !own.has(folded(tag))) return false
        if (state === 'exclude' && own.has(folded(tag))) return false
      }
      return true
    }

    function creatorRows(list) {
      const groups = new Map()
      for (const video of list) {
        if (!video.mid) continue
        const group = groups.get(video.mid) || { mid: video.mid, author: video.author, fans: video.fans, hits: 0, plays: 0, best: null }
        group.hits++
        group.plays += video.play
        if (Number.isFinite(video.fans)) group.fans = video.fans
        if (!group.best || (video.playFanRatio ?? -1) > (group.best.playFanRatio ?? -1)) group.best = video
        groups.set(video.mid, group)
      }
      return [...groups.values()].sort((left, right) => right.hits - left.hits || (right.best?.playFanRatio ?? -1) - (left.best?.playFanRatio ?? -1))
    }

    function sourceText(t, source) {
      if (!source) return null
      const who = source.identity === 'account' ? t('sourceAccount', { name: source.account || '' }) : t('sourceGuest')
      return source.via === 'page' ? `${who} · ${t('sourcePage')}` : who
    }

    function CreatorList({ t, creators, onPick }) {
      return h('div', { className: 'vw-creators' }, creators.map(group => h('article', { key: group.mid, className: 'vw-creator', 'data-mid': group.mid },
        h('div', { className: 'vw-creator-main' },
          h('a', { href: `https://space.bilibili.com/${group.mid}`, target: '_blank', rel: 'noreferrer', title: t('openSpace'), 'data-dsh-no-drag': '' }, h('b', null, group.author)),
          h('span', null, Number.isFinite(group.fans) ? t('fans', { count: compact(group.fans) }) : t('fansUnknown'))),
        h('span', { className: 'vw-creator-hits' }, t('creatorHits', { count: group.hits })),
        h('span', { className: 'vw-creator-best' }, Number.isFinite(group.best?.playFanRatio) ? t('creatorBest', { value: ratioText(group.best.playFanRatio) }) : '—'),
        h('a', { className: 'vw-creator-top', href: `https://www.bilibili.com/video/${group.best.bvid}`, target: '_blank', rel: 'noreferrer', title: group.best.title, 'data-dsh-no-drag': '' }, group.best.title),
        h('button', { className: 'vw-ghost', onClick: () => onPick(group) }, t('creatorVideos')))))
    }

    const TABS = ['topics', 'board', 'library', 'studio', 'publish', 'inspirations']
    const SHEET_DEFAULT = 432
    const SHEET_MIN = 360
    const SHEET_MAX = 960
    const SHEET_CONTENT_MIN = 360
    const SHEET_NARROW = SHEET_MIN + SHEET_CONTENT_MIN
    const SHEET_STEP = 24
    const SHEET_STEP_LARGE = 96
    const SHEET_KEY = 'dsh-video-workbench.sheetW'
    const ANALYZE_DELAY = 450
    const ACTIVE_STATUS = new Set(['queued', 'running'])
    const RETRY_DOWNLOAD = new Set(['failed', 'cancelled', 'interrupted'])
    const RETRY_RENDER = new Set(['failed', 'cancelled'])
    const FX_ICON = { clean: 'wave', jump: 'scissors', decimate: 'layers', sweep: 'wand' }
    const PARAM_UNIT = { minSilence: 's', padding: 's', every: 's', drop: 's', fps: 'fps', period: 's' }

    const isActive = item => ACTIVE_STATUS.has(item?.status)
    const percent = value => Math.max(0, Math.min(100, Math.round(Number(value) || 0)))
    const timecode = value => Number.isFinite(value) ? duration(Math.max(0, Math.round(value))) : '—'
    const bytesText = value => {
      if (!Number.isFinite(value) || value <= 0) return null
      const units = ['B', 'KB', 'MB', 'GB', 'TB']
      let size = value
      let unit = 0
      while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit++ }
      return `${size >= 100 || unit === 0 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`
    }
    const fileName = path => String(path || '').split(/[\\/]/).pop()
    const assetKey = item => `${item.kind}:${item.id}`
    const dirName = path => {
      const text = String(path || '')
      const index = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'))
      return index > 0 ? text.slice(0, index) : ''
    }
    const isMac = () => /Mac/i.test(globalThis.navigator?.platform || globalThis.navigator?.userAgent || '')
    const revealLabel = t => t(isMac() ? 'revealFinder' : 'reveal')
    const shortcutLabel = index => isMac() ? `⌘${index}` : `Ctrl+${index}`
    const effectList = (t, effects) => (Array.isArray(effects) ? effects : [])
      .map(effect => effectLabel(t, typeof effect === 'string' ? effect : effect?.type)).filter(Boolean)
    const specText = (t, item) => (item.kind === 'render'
      ? [effectList(t, item.effects).join(' + '), bytesText(item.size)]
      : [Number.isFinite(item.height) ? `${item.height}p` : null, item.codec ? String(item.codec).toUpperCase() : null, bytesText(item.size)]
    ).filter(Boolean).join(' · ')
    const bilibiliUrl = bvid => `https://www.bilibili.com/video/${encodeURIComponent(bvid)}`
    const embedUrl = bvid => `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(bvid)}&autoplay=1&high_quality=1&danmaku=0`
    const sheetMaxFor = rootWidth => Math.max(SHEET_MIN, Math.min(SHEET_MAX, rootWidth - SHEET_CONTENT_MIN))
    const clampNumber = (value, field) => {
      const numeric = Number(value)
      return Number.isFinite(numeric) ? Math.min(field.max, Math.max(field.min, numeric)) : field.value
    }

    function readSheetWidth() {
      try {
        const value = Number(window.localStorage?.getItem(SHEET_KEY))
        return Number.isFinite(value) && value >= SHEET_MIN ? Math.round(value) : SHEET_DEFAULT
      } catch { return SHEET_DEFAULT }
    }

    function storeSheetWidth(value) {
      try { window.localStorage?.setItem(SHEET_KEY, String(value)) } catch {
        // Storage can be unavailable (locked profile, quota); the width still applies for this session.
      }
    }

    function initialEffects() {
      const values = {}
      for (const type of EFFECT_ORDER) values[type] = Object.fromEntries(EFFECT_SPEC[type].map(field => [field.key, String(field.value)]))
      return { picked: [], values }
    }

    function effectProblems(fx) {
      const problems = {}
      for (const type of fx.picked) for (const field of EFFECT_SPEC[type]) {
        const problem = paramProblem(fx.values[type][field.key], field, fx.values[type])
        if (problem) problems[`${type}.${field.key}`] = { problem, field }
      }
      return problems
    }

    const PLAN_ASPECTS = ['source', '9:16', '16:9']
    const PLAN_FITS = ['pad', 'crop']

    /** A saved plan stores effects as a flat array; the form works on picked + values. */
    function fxFromEffects(effects) {
      const fx = initialEffects()
      const picked = []
      for (const effect of Array.isArray(effects) ? effects : []) {
        if (!EFFECT_ORDER.includes(effect?.type) || picked.includes(effect.type)) continue
        picked.push(effect.type)
        for (const field of EFFECT_SPEC[effect.type]) {
          const value = Number(effect[field.key])
          fx.values[effect.type][field.key] = String(Number.isFinite(value) ? Math.min(field.max, Math.max(field.min, value)) : field.value)
        }
      }
      fx.picked = EFFECT_ORDER.filter(type => picked.includes(type))
      return fx
    }

    function planEffectsOf(fx) {
      return EFFECT_ORDER.filter(type => fx.picked.includes(type))
        .map(type => ({ type, ...Object.fromEntries(EFFECT_SPEC[type].map(field => [field.key, Number(fx.values[type][field.key])])) }))
    }

    /** Missing or out-of-range saved params fall back to the form default, so drafts never read as dirty. */
    function storedEffectValue(effect, field) {
      const value = Number(effect?.[field.key])
      return Number.isFinite(value) ? Math.min(field.max, Math.max(field.min, value)) : field.value
    }

    /** Compares effect arrays on the contract fields only, so stray keys never mark a plan dirty. */
    function sameEffects(left, right) {
      const norm = list => (Array.isArray(list) ? list : []).filter(effect => effect && EFFECT_ORDER.includes(effect.type))
        .map(effect => ({ type: effect.type, values: EFFECT_SPEC[effect.type].map(field => storedEffectValue(effect, field)) }))
        .sort((one, two) => EFFECT_ORDER.indexOf(one.type) - EFFECT_ORDER.indexOf(two.type))
      return JSON.stringify(norm(left)) === JSON.stringify(norm(right))
    }

    const trimWindowOf = (from, to, trimmed) => trimmed ? { start: Number(from.toFixed(3)), end: Number(to.toFixed(3)) } : null
    function planWindowOf(trim, total) {
      const start = Number(trim?.start)
      const end = Number(trim?.end)
      if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
      if (start <= 0.01 && (!(total > 0) || end >= total - 0.01)) return null
      return { start, end }
    }
    function sameTrim(left, right) {
      const norm = window => {
        const start = Number(window?.start)
        const end = Number(window?.end)
        return Number.isFinite(start) && Number.isFinite(end) && end > start ? `${start.toFixed(2)}|${end.toFixed(2)}` : ''
      }
      return norm(left) === norm(right)
    }

    function fxHint(t, type, values) {
      const params = {}
      for (const field of EFFECT_SPEC[type]) params[field.key] = clampNumber(values[field.key], field)
      return t(`fxHint.${type}`, params)
    }

    function jumpSegments(total, every, drop) {
      if (!(total > 0) || !(every > 0) || !(drop > 0) || drop >= every) return []
      const segments = []
      for (let start = every - drop; start < total && segments.length < 2000; start += every) {
        segments.push({ start, end: Math.min(total, start + drop) })
      }
      return segments
    }

    function silenceCuts(silences, padding) {
      const pad = Math.max(0, Number(padding) || 0)
      return silences.map(item => ({ start: item.start + pad, end: item.end - pad })).filter(item => item.end > item.start)
    }

    function libraryStats(items) {
      const done = items.filter(item => item.status === 'done' && item.exists !== false)
      return {
        sources: done.filter(item => item.kind === 'source').length,
        renders: done.filter(item => item.kind === 'render').length,
        active: items.filter(isActive).length,
        failed: items.filter(item => ['failed', 'interrupted'].includes(item.status)).length,
        bytes: done.reduce((sum, item) => sum + (Number.isFinite(item.size) ? item.size : 0), 0)
      }
    }

    /** Local stand-in for `/library`, built from `/state`, so the tabs stay usable before or without the media endpoints. */
    function libraryFromState(data) {
      const videos = new Map((data?.board || []).map(video => [video.bvid, video]))
      const downloads = data?.downloads || []
      const sources = new Map(downloads.map(item => [item.id, item]))
      const entry = (item, kind, bvid) => {
        const video = bvid ? videos.get(bvid) : null
        const done = item.status === 'done'
        return {
          id: item.id, kind, downloadId: kind === 'source' ? item.id : item.downloadId || null,
          bvid: bvid || null, title: video?.title || item.title || null, author: video?.author ?? null, mid: video?.mid ?? null,
          fans: video?.fans ?? null, pic: video?.pic || null, typename: video?.typename ?? null,
          status: item.status, progress: done ? 100 : item.progress ?? 0, error: item.error || null, message: item.message || null,
          effects: kind === 'render' ? item.effects || [] : null,
          planId: kind === 'render' ? item.planId || null : null,
          file: done ? (kind === 'source' ? item.file || item.output : item.output) || null : null,
          exists: done, size: null, duration: Number.isFinite(video?.duration) ? video.duration : null,
          width: null, height: null, codec: null, fps: null,
          createdAt: item.createdAt ?? null, finishedAt: item.finishedAt ?? null, mediaUrl: null
        }
      }
      const items = [
        ...downloads.map(item => entry(item, 'source', item.bvid)),
        ...rendersOf(data).map(item => entry(item, 'render', sources.get(item.downloadId)?.bvid))
      ].sort((left, right) => (right.finishedAt || right.createdAt || 0) - (left.finishedAt || left.createdAt || 0))
      return { items, stats: libraryStats(items), dir: data?.state?.settings?.downloadDir || null, tools: data?.tools || null }
    }

    function useLibrary({ watching, signature }) {
      const [view, setView] = useState({ ready: false, data: null, error: null })
      const alive = useRef(true)
      const pending = useRef(null)
      const load = useCallback(async () => {
        pending.current?.abort()
        const controller = new AbortController()
        pending.current = controller
        try {
          const data = await request('/library', { signal: controller.signal })
          if (!Array.isArray(data?.items)) throw new ApiError('UNAVAILABLE', 200)
          if (alive.current && pending.current === controller) setView({ ready: true, data, error: null })
        } catch (error) {
          if (error?.name === 'AbortError') return
          if (alive.current && pending.current === controller) setView(current => ({ ...current, ready: true, error: error?.code || 'UNAVAILABLE' }))
        }
      }, [])
      useEffect(() => {
        alive.current = true
        return () => { alive.current = false; pending.current?.abort() }
      }, [])
      useEffect(() => { void load() }, [load, signature])
      const active = Boolean(view.data?.stats?.active)
      useEffect(() => {
        if (!watching) return
        void load()
        const timer = setInterval(() => { void load() }, active ? 2500 : 6000)
        return () => clearInterval(timer)
      }, [watching, active, load])
      const apply = useCallback(data => {
        pending.current?.abort()
        pending.current = null
        if (alive.current) setView({ ready: true, data, error: null })
      }, [])
      return { view, load, apply }
    }

    function useInspirations({ enabled }) {
      const [state, setState] = useState({ ready: false, items: [], error: null })
      const alive = useRef(true)
      const pending = useRef(null)
      const load = useCallback(async (silent = false) => {
        pending.current?.abort()
        const controller = new AbortController()
        pending.current = controller
        if (!silent) setState(current => ({ ...current, error: null }))
        try {
          const data = await request('/inspirations', { signal: controller.signal })
          if (!Array.isArray(data?.items)) throw new ApiError('UNAVAILABLE', 200)
          if (alive.current && pending.current === controller) setState({ ready: true, items: data.items, error: null })
        } catch (error) {
          if (error?.name === 'AbortError') return
          if (alive.current && pending.current === controller) setState(current => ({ ...current, ready: true, error: error?.code || 'UNAVAILABLE' }))
        }
      }, [])
      useEffect(() => {
        alive.current = true
        return () => { alive.current = false; pending.current?.abort() }
      }, [])
      const active = state.items.some(item => ['queued', 'downloading', 'analyzing'].includes(item.status))
      useEffect(() => {
        if (!enabled) return undefined
        void load()
        const timer = setInterval(() => { void load(true) }, active ? 1500 : 8000)
        return () => clearInterval(timer)
      }, [enabled, active, load])
      const apply = useCallback(items => {
        pending.current?.abort()
        pending.current = null
        if (alive.current) setState({ ready: true, items, error: null })
      }, [])
      return { ...state, load, apply }
    }

    /** Topics are draft-only, so they load lazily with the tab rather than on mount. */
    function useTopics({ enabled }) {
      const [state, setState] = useState({ sets: [], ready: false, error: null })
      const alive = useRef(true)
      const load = useCallback(async () => {
        try {
          const reply = await request('/topics')
          if (alive.current) setState({ sets: topicList(reply), ready: true, error: null })
        } catch (error) {
          if (alive.current) setState(current => ({ ...current, ready: true, error: error.code }))
        }
      }, [])
      useEffect(() => {
        if (!enabled) return undefined
        alive.current = true
        void load()
        return () => { alive.current = false }
      }, [enabled, load])
      const put = useCallback(set => setState(current => ({ ...current, sets: [set, ...current.sets].slice(0, 10), error: null })), [])
      return { ...state, load, put, latest: state.sets[0] || null }
    }

    const TC_INTERVALS = [60, 120, 360, 720, 1440]
    const TC_INTERVAL_OPTIONS = [...TC_INTERVALS, 0]

    /** The service may answer `{ snapshot }` or the snapshot itself; anything else is "no snapshot". */
    function topicSnapshot(reply) {
      const value = reply && typeof reply === 'object' && reply.snapshot !== undefined ? reply.snapshot : reply
      if (!value || typeof value !== 'object' || !Array.isArray(value.topics)) return null
      if (!value.at && !value.topics.length) return null
      return {
        at: value.at || null,
        source: value.source && typeof value.source === 'object' ? value.source : {},
        platformStats: Array.isArray(value.platformStats) ? value.platformStats : [],
        topics: value.topics,
        platforms: Array.isArray(value.platforms) ? value.platforms : ['youtube', 'tiktok', 'reddit', 'x'],
        sources: Array.isArray(value.sources) ? value.sources : null,
        quota: value.quota && typeof value.quota === 'object' ? value.quota : null,
        estimate: value.estimate && typeof value.estimate === 'object' ? value.estimate : null,
        scanning: value.scanning === true,
        intervalMinutes: Number.isFinite(value.intervalMinutes) ? value.intervalMinutes : null,
        enabled: typeof value.enabled === 'boolean' ? value.enabled : null,
        auto: value.auto && typeof value.auto === 'object' ? value.auto : null,
        version: typeof value.version === 'string' || Number.isFinite(value.version) ? value.version : null
      }
    }

    function topicInterval(snapshot) {
      if (!snapshot) return null
      const raw = snapshot.intervalMinutes ?? snapshot.auto?.intervalMinutes ?? snapshot.auto?.minutes ?? snapshot.settings?.intervalMinutes
      if (raw === null || raw === undefined || raw === '') return null
      const minutes = Number(raw)
      if (!Number.isFinite(minutes) || minutes < 0) return null
      return minutes
    }

    /** Select state: a disabled schedule reads as 0 (关闭) even when a minute value is stored. */
    function topicIntervalState(snapshot) {
      if (!snapshot) return null
      if (snapshot.enabled === false) return 0
      return topicInterval(snapshot)
    }

    /** TTL lives in the service: a plain GET reuses the 15-minute snapshot, only `force` rescans. */
    function useTopicCenter({ enabled }) {
      const [state, setState] = useState({ ready: false, loading: false, scanning: false, patching: false, error: null, snapshot: null, interval: 120 })
      const alive = useRef(true)

      const load = useCallback(async () => {
        setState(current => ({ ...current, loading: true, error: null }))
        try {
          const reply = await request('/topic-center')
          if (!alive.current) return
          const snapshot = topicSnapshot(reply)
          setState(current => ({
            ...current, ready: true, loading: false, error: null,
            snapshot: snapshot ?? current.snapshot, interval: topicIntervalState(snapshot) ?? current.interval
          }))
        } catch (error) {
          if (!alive.current) return
          setState(current => ({ ...current, ready: true, loading: false, error: error?.code || 'UNAVAILABLE' }))
        }
      }, [])

      const refresh = useCallback(async ({ query, targets } = {}) => {
        setState(current => ({ ...current, scanning: true, error: null }))
        try {
          const body = { force: true }
          if (query) body.query = query
          if (Array.isArray(targets) && targets.length) body.targets = targets
          const reply = await request('/topic-center/refresh', { method: 'POST', body })
          if (!alive.current) return
          const snapshot = topicSnapshot(reply)
          setState(current => ({
            ...current, ready: true, scanning: false, error: snapshot ? null : current.error,
            snapshot: snapshot ?? current.snapshot, interval: topicIntervalState(snapshot) ?? current.interval
          }))
        } catch (error) {
          if (!alive.current) return
          setState(current => ({ ...current, ready: true, scanning: false, error: error?.code || 'UNAVAILABLE' }))
        }
      }, [])

      const patchInterval = useCallback(async minutes => {
        const value = Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 0
        setState(current => ({ ...current, patching: true, interval: value, error: null }))
        try {
          const reply = await request('/topic-center/settings', { method: 'POST', body: { intervalMinutes: value, enabled: value > 0 } })
          if (!alive.current) return
          const snapshot = topicSnapshot(reply)
          setState(current => ({
            ...current, patching: false,
            snapshot: snapshot ?? current.snapshot, interval: topicIntervalState(snapshot) ?? value
          }))
        } catch (error) {
          if (!alive.current) return
          setState(current => ({ ...current, patching: false, error: error?.code || 'UNAVAILABLE' }))
        }
      }, [])

      /** Picking sources is a setting, never a scan: the next refresh uses whatever is ticked here. */
      const patchSources = useCallback(async id => {
        const base = tcSourceList(state.snapshot?.sources)
        if (base.length <= 1 && base.includes(id)) return
        const next = base.includes(id) ? base.filter(item => item !== id) : [...base, id]
        if (!next.length) return
        setState(state_ => ({
          ...state_,
          patching: true,
          error: null,
          snapshot: state_.snapshot ? { ...state_.snapshot, sources: next } : state_.snapshot,
          sources: next
        }))
        try {
          const reply = await request('/topic-center/settings', { method: 'POST', body: { sources: next } })
          if (!alive.current) return
          const snapshot = topicSnapshot(reply)
          setState(state_ => ({
            ...state_, patching: false, snapshot: snapshot ?? state_.snapshot,
            sources: (Array.isArray(snapshot?.sources) && snapshot.sources.length ? snapshot.sources : next)
          }))
        } catch (error) {
          if (!alive.current) return
          /** The optimistic tick is reverted so the panel never disagrees with the server. */
          setState(state_ => ({
            ...state_, patching: false, error: error?.code || 'UNAVAILABLE',
            snapshot: state_.snapshot ? { ...state_.snapshot, sources: base } : state_.snapshot,
            sources: base
          }))
        }
      }, [state.snapshot?.sources])

      useEffect(() => {
        if (!enabled) return undefined
        alive.current = true
        void load()
        return () => { alive.current = false }
      }, [enabled, load])

      /** A background scan keeps `snapshot.scanning` true; poll lightly until it flips or the tab hides. */
      const background = Boolean(state.snapshot?.scanning)
      useEffect(() => {
        if (!enabled || !background) return undefined
        let live = true
        const tick = async () => {
          if (!live || !alive.current || document.hidden) return
          try {
            const reply = await request('/topic-center')
            if (!live || !alive.current) return
            const snapshot = topicSnapshot(reply)
            if (!snapshot) return
            setState(current => ({
              ...current, ready: true, snapshot,
              interval: topicIntervalState(snapshot) ?? current.interval
            }))
          } catch {}
        }
        const timer = setInterval(() => { void tick() }, 8000)
        const wake = () => { if (!document.hidden) void tick() }
        document.addEventListener('visibilitychange', wake)
        return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', wake) }
      }, [enabled, background])

      return { ...state, load, refresh, patchInterval, patchSources, sources: state.snapshot?.sources || null }
    }

    function useRootWidth(ref) {
      const [width, setWidth] = useState(() => window.innerWidth || 1280)
      useEffect(() => {
        const node = ref.current
        if (!node) return
        const measure = () => setWidth(Math.round(node.getBoundingClientRect().width || window.innerWidth || 1280))
        measure()
        if (typeof ResizeObserver === 'function') {
          const observer = new ResizeObserver(measure)
          observer.observe(node)
          return () => observer.disconnect()
        }
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
      }, [ref])
      return width
    }

    function revealCard(root, bvid) {
      const card = root?.querySelector(`.vw-card[data-bvid="${globalThis.CSS?.escape ? globalThis.CSS.escape(bvid) : bvid}"]`)
      if (!card) return
      let box = card.parentElement
      while (box && box !== root && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
      if (!box || box === root) return
      const pad = 12
      const item = card.getBoundingClientRect()
      const port = box.getBoundingClientRect()
      const offset = item.top < port.top + pad ? item.top - port.top - pad
        : item.bottom > port.bottom - pad ? Math.min(item.bottom - port.bottom + pad, item.top - port.top - pad) : 0
      if (offset) box.scrollBy?.({ top: offset, behavior: 'smooth' })
    }

    function sourceFor(downloads, bvid) {
      const own = (downloads || []).filter(item => item.bvid === bvid)
      return own.find(item => item.status === 'done') || own.find(isActive) || own[0] || null
    }

    const basisKey = basis => {
      const value = String(basis || '')
      if (value.startsWith('subtitle')) return 'basisSubtitle'
      if (value.startsWith('asr')) return 'basisAsr'
      return value.split('+').includes('comments') ? 'basisComments' : 'basisMetadata'
    }
    const basisText = (t, basis) => [t(basisKey(basis)), String(basis || '').split('+').includes('frames') ? t('basisFrames') : null].filter(Boolean).join(' + ')
    const basisTitle = (t, summary) => [
      summary.missing ? optionalText(t, `missing.${summary.missing}`) : null,
      summary.asr ? optionalText(t, `asr.${summary.asr.status === 'done' ? 'done' : summary.asr.reason}`) : null
    ].filter(Boolean).join(' · ') || undefined
    const POINT_TIME = /^(\d{1,2}:\d{2}(?::\d{2})?)\s+(.+)$/s

    function publishedText(t, pubdate) {
      if (!Number.isFinite(pubdate) || pubdate <= 0) return null
      const ms = pubdate < 1e12 ? pubdate * 1000 : pubdate
      const hours = Math.max(0, (Date.now() - ms) / 3600000)
      return hours >= 24 ? t('publishedDays', { n: Math.round(hours / 24) }) : t('publishedHours', { n: Math.max(1, Math.round(hours)) })
    }

    function summaryLabel(t, video) {
      const job = video.summaryJob
      if (job?.status === 'running' && job.stage === 'asr') return t('summaryAsr')
      if (job?.status === 'running' || job?.status === 'queued') return t('summaryPending')
      if (job?.status === 'failed') return t('summaryFailed')
      return video.summary ? t('viewSummary') : t('summarize')
    }

    function Toggle({ checked, onChange, label }) {
      return h('label', { className: 'vw-toggle vw-switchy' },
        h('input', { type: 'checkbox', checked, onChange }),
        h('i', { 'aria-hidden': 'true' }),
        h('span', null, label))
    }

    function TopNav({ t, tab, onTab, counts, pulses, runnerLabel, account, onAccounts, onSettings, action, chip }) {
      return h('header', { className: 'vw-toolbar', 'data-dsh-workbench-toolbar': '' },
        h('div', { className: 'vw-brand' }, h('span', { className: 'vw-logo' }, h(Icon, { name: 'radar', size: 14 })), h('b', null, t('title'))),
        h('nav', { className: 'vw-nav', 'aria-label': t('nav'), 'data-dsh-no-drag': '' },
          TABS.map((id, index) => h('button', {
            key: id, type: 'button', 'data-tab': id, 'aria-current': tab === id ? 'page' : undefined,
            title: `${t(`tab.${id}`)} · ${shortcutLabel(index + 1)}`, onClick: () => onTab(id)
          },
          t(`tab.${id}`),
          counts[id] ? h('span', { className: 'vw-n' }, String(counts[id])) : null,
          pulses[id] ? h('i', { className: 'vw-pulse', role: 'img', 'aria-label': t('inProgress') }) : null))),
        chip || null,
        runnerLabel ? h('span', { className: 'vw-runner', role: 'status' }, h('i', null), h('span', null, runnerLabel)) : null,
        h('span', { className: 'vw-grow' }),
        h('button', { className: `vw-account${account ? ' vw-signed' : ''}`, onClick: onAccounts, 'aria-label': t('accounts'), title: t('accounts'), 'data-dsh-no-drag': '' },
          account ? h(Avatar, { account, size: 24 }) : h('span', { className: 'vw-avatar vw-avatar-empty', style: { width: 24, height: 24 } }, h(Icon, { name: 'user', size: 13 })),
          h('span', { className: 'vw-account-name' }, account ? account.name : t('signIn'))),
        h('button', { className: 'vw-icon', onClick: onSettings, 'aria-label': t('settings'), title: t('settings'), 'data-dsh-no-drag': '' }, h(Icon, { name: 'gear', size: 16 })),
        action)
    }

    function WatchRail({ t, watches, watchId, total, accounts, platforms, tools, onPick, onEdit, onAdd, onAccounts }) {
      const ruleText = watch => [
        t('ruleMinPlay', { value: compact(watch.minPlay || 0) }),
        watch.maxFans ? t('ruleMaxFans', { value: compact(watch.maxFans) }) : null,
        t('days7', { n: watch.days }),
        ...(() => {
          const plan = watch.schedule
          if (!plan?.enabled) return []
          if (plan.mode === 'interval') {
            return [plan.intervalMinutes % 60 === 0
              ? t('everyHours', { n: plan.intervalMinutes / 60 })
              : t('everyMinutes', { n: plan.intervalMinutes })]
          }
          return [t('scheduledOn', { time: plan.time })]
        })()
      ].filter(Boolean)
      const footText = watch => {
        if (watch.lastRun) return h(React.Fragment, null, h('span', null, clock(watch.lastRun.at)), h('b', null, t('freshBadge', { count: watch.lastRun.fresh?.length ?? 0 })))
        if (watch.lastAttempt?.status === 'failed') {
          return h('span', { className: 'vw-bad' }, watch.lastAttempt.error === 'BILIBILI_VERIFY' ? t('needVerify') : t('failed', { code: watch.lastAttempt.error }))
        }
        return h('span', null, t('never'))
      }
      const missing = [!tools?.ytDlp ? 'yt-dlp' : null, !tools?.ffmpeg ? 'ffmpeg' : null].filter(Boolean)
      return h('aside', { className: 'vw-rail' },
        h('div', { className: 'vw-rail-head' },
          h('span', { className: 'vw-rail-label' }, t('monitors')),
          h('button', { className: 'vw-rail-add', onClick: onAdd, 'aria-label': t('addWatch'), title: t('addWatch') }, h(Icon, { name: 'plus', size: 14 }))),
        h('button', { className: `vw-watch-all${watchId ? '' : ' vw-on'}`, 'aria-pressed': watchId ? 'false' : 'true', onClick: () => onPick('') },
          h('span', null, t('all')), h('span', { className: 'vw-num' }, String(total))),
        watches.map(watch => h('div', { key: watch.id, className: `vw-watch-card${watchId === watch.id ? ' vw-on' : ''}`, 'data-watch': watch.id },
          h('button', { className: 'vw-watch-main', 'aria-pressed': watchId === watch.id ? 'true' : 'false', onClick: () => onPick(watch.id) },
            h('span', { className: 'vw-watch-name', title: watch.name }, watch.name),
            h('span', { className: 'vw-watch-kw' }, (watch.keywords || []).join(' / ')),
            h('span', { className: 'vw-watch-rules' }, ruleText(watch).map(text => h('span', { key: text }, text))),
            h('span', { className: 'vw-watch-foot' }, footText(watch))),
          h('button', { className: 'vw-watch-gear', 'aria-label': `${t('editWatch')} · ${watch.name}`, title: t('editWatch'), onClick: () => onEdit(watch) }, h(Icon, { name: 'gear', size: 13 })))),
        h('div', { className: 'vw-rail-divider' }),
        h('div', { className: 'vw-rail-head' }, h('span', { className: 'vw-rail-label' }, t('platforms'))),
        platforms.map(platform => {
          const own = accounts.filter(account => account.platform === platform.id)
          return h('button', {
            key: platform.id, className: `vw-platform-row${own.some(account => account.active) ? ' vw-on' : ''}`,
            onClick: onAccounts, 'data-platform': platform.id
          },
          h('i', { 'aria-hidden': 'true' }),
          h('span', null, t(`platform.${platform.id}`)),
          h('em', null, platform.supported
            ? own.length === 1 ? t('accountCountOne', { count: own.length }) : t('accountCount', { count: own.length })
            : t('comingSoon')))
        }),
        h('div', { className: 'vw-rail-foot' },
          h('p', null, t('scheduleInline')),
          h('p', { className: missing.length ? 'vw-bad' : 'vw-ok-line' }, h('i', { 'aria-hidden': 'true' }), missing.length ? t('toolsMissing', { name: missing.join(', ') }) : t('toolsOk')),
          tools?.asr === false ? h('p', { className: 'vw-asr-line', title: t('asrMissingHint') }, h('i', { 'aria-hidden': 'true' }), t('asrMissing')) : null))
    }

    function VideoCard({ t, video, selected, open, source, onToggle, onOpen, onSummarize, onDownload, onStudio, onCopyLink }) {
      const job = video.summaryJob
      const hot = Number.isFinite(video.playFanRatio) && video.playFanRatio >= 10
      const measured = video.velocity?.basis === 'observed'
      const window = video.velocity ? (measured
        ? video.velocity.hours < 1 ? t('minutes', { n: Math.round(video.velocity.hours * 60) }) : t('hoursShort', { n: Math.round(video.velocity.hours * 10) / 10 })
        : t('sincePublish')) : null
      const rank = video.rank
      const pace = [
        h('span', { key: 'play', className: 'vw-pace-play' }, t('play', { count: compact(video.play) })),
        h('span', { key: 'rate' }, [
          video.velocity ? h('span', {
            key: 'velocity',
            className: measured ? 'vw-observed' : null,
            title: measured ? t('velocityObserved', { hours: video.velocity.hours }) : t('velocityLifetime')
          }, measured ? `${t('measured')} ` : '', t(measured ? 'velocity' : 'velocityAverage', { value: compact(Math.round(video.velocity.perHour)) }),
          window ? h('small', { className: 'vw-window' }, window) : null) : null,
          video.growth ? h('span', { key: 'growth', className: 'vw-observed' }, t('growth', { value: compact(video.growth.plays) })) : null,
          video.engagement !== null && video.engagement !== undefined ? h('span', { key: 'engagement' }, t('engagement', { value: (video.engagement * 100).toFixed(1) })) : null
        ].filter(Boolean)),
        rank ? h('span', { key: 'rank', className: 'vw-rank' }, t('rank', { n: rank.now }),
          rank.delta ? h('small', { className: rank.delta > 0 ? 'vw-rise' : 'vw-fall' }, t(rank.delta > 0 ? 'rankUp' : 'rankDown', { n: Math.abs(rank.delta) })) : null) : null
      ]
      const busy = job?.status === 'running' || job?.status === 'queued'
      const done = source?.status === 'done'
      const pending = isActive(source)
      return h('article', { className: `vw-card${selected ? ' vw-on' : ''}${open ? ' vw-open' : ''}`, 'data-bvid': video.bvid },
        h('button', { type: 'button', className: 'vw-cover', onClick: onOpen, 'aria-label': `${t('detail')} · ${video.title}`, 'data-dsh-no-drag': '' },
          video.pic ? h('img', { src: video.pic, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' })
            : h('span', { className: 'vw-cover-fallback' }, h(Icon, { name: 'play', size: 22 })),
          Number.isFinite(video.heat?.score) ? h('span', { className: 'vw-heat', title: t('heatScore') }, t('heat'), h('b', null, String(Math.round(video.heat.score)))) : null,
          video.fresh || hot || video.lastSeenAt > video.firstSeenAt ? h('span', { className: 'vw-badges' },
            video.fresh ? h('span', { className: 'vw-badge-fresh' }, t('freshLabel'))
              : video.lastSeenAt > video.firstSeenAt ? h('span', { className: 'vw-badge-return' }, t('returning')) : null,
            hot ? h('span', { className: 'vw-badge-hot' }, t('ratioHot')) : null) : null,
          Number.isFinite(video.duration) ? h('span', { className: 'vw-time' }, duration(video.duration)) : null),
        h('label', { className: 'vw-check' }, h('input', { type: 'checkbox', checked: selected, onChange: onToggle, 'aria-label': t('pick', { title: video.title }) }), h(Icon, { name: 'check', size: 12 })),
        h('div', { className: 'vw-card-body' },
          h('h3', null, h('button', { type: 'button', className: 'vw-title', title: video.title, onClick: onOpen }, video.title)),
          h('p', { className: 'vw-up' },
            h('span', null, video.author),
            h('span', { className: 'vw-dot' }),
            h('span', { className: 'vw-num' }, Number.isFinite(video.fans) ? t('fans', { count: compact(video.fans) }) : t('fansUnknown'))),
          h('div', { className: 'vw-figures' },
            h('span', { className: 'vw-ratio', title: Number.isFinite(video.playFanRatio) ? t('ratio', { value: ratioText(video.playFanRatio) }) : undefined },
              h('span', { className: 'vw-ratio-label' }, t('ratioLabel')), ' ',
              h('b', null, Number.isFinite(video.playFanRatio) ? `${ratioText(video.playFanRatio)}×` : '—')),
            h('p', { className: 'vw-pace' }, pace)),
          video.tags?.length ? h('p', { className: 'vw-tags' }, video.tags.slice(0, 5).map(tag => h('span', { key: tag }, tag))) : null,
          h('div', { className: 'vw-card-actions' },
            h('button', { className: 'vw-ghost', 'data-action': 'summary', onClick: video.summary && !busy && job?.status !== 'failed' ? onOpen : onSummarize, disabled: busy },
              h(Icon, { name: 'spark', size: 13 }), summaryLabel(t, video)),
            done ? h('button', { className: 'vw-ghost', 'data-action': 'studio', onClick: onStudio }, h(Icon, { name: 'scissors', size: 13 }), t('toStudio'))
              : h('button', { className: 'vw-ghost', 'data-action': 'download', onClick: onDownload, disabled: pending },
                h(Icon, { name: 'download', size: 13 }), pending ? t('downloadingPct', { value: percent(source.progress) }) : t('download')),
            h('button', { className: 'vw-link', title: t('copyLink'), 'aria-label': t('copyLink'), onClick: onCopyLink }, h(Icon, { name: 'link', size: 14 })))))
    }

    function SkeletonGrid() {
      return h('div', { className: 'vw-grid', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(index => h('div', { key: index, className: 'vw-sk-card' },
        h('i', { className: 'vw-sk-a' }), h('i', { className: 'vw-sk-b' }), h('i', { className: 'vw-sk-c' }), h('i', { className: 'vw-sk-d' }))))
    }
    /** Tab trap + focus restore for non-Dialog overlays; Escape is routed by the panel so the close order stays in one place. */
    function useTrap(ref, trap = true) {
      const trapping = useRef(trap)
      trapping.current = trap
      useEffect(() => {
        const previous = document.activeElement
        const onKey = event => {
          if (event.key !== 'Tab' || !ref.current || !trapping.current) return
          const box = ref.current
          if (document.querySelector('.vw-dialog') && !box.contains(document.querySelector('.vw-dialog'))) return
          const items = [...box.querySelectorAll(FOCUSABLE)].filter(node => !node.closest('[hidden]'))
          if (!items.length) { event.preventDefault(); box.focus(); return }
          const first = items[0]
          const last = items[items.length - 1]
          if (!box.contains(document.activeElement)) { event.preventDefault(); first.focus(); return }
          if (event.shiftKey && (document.activeElement === first || document.activeElement === box)) { event.preventDefault(); last.focus() }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
        }
        window.addEventListener('keydown', onKey)
        if (ref.current && !ref.current.contains(document.activeElement)) ref.current.focus()
        return () => {
          window.removeEventListener('keydown', onKey)
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) previous.focus()
        }
      }, [])
    }

    function SheetResizer({ t, width, max, onChange }) {
      const drag = useRef(null)
      const latest = useRef(width)
      latest.current = width
      const finish = () => {
        if (!drag.current) return
        drag.current = null
        document.body.classList.remove('vw-resizing')
        onChange(latest.current, true, false)
      }
      useEffect(() => () => document.body.classList.remove('vw-resizing'), [])
      return h('div', {
        className: 'vw-sheet-resizer', role: 'separator', tabIndex: 0, 'aria-orientation': 'vertical',
        'aria-label': t('sheetResize'), title: t('sheetResizeHint'),
        'aria-valuemin': SHEET_MIN, 'aria-valuemax': max, 'aria-valuenow': width,
        onPointerDown: event => {
          if (event.button !== undefined && event.button !== 0) return
          event.preventDefault()
          drag.current = { x: event.clientX, width }
          document.body.classList.add('vw-resizing')
          try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch {
            // Capture can fail for synthetic or already-released pointers; window-level moves still arrive while pressed.
          }
        },
        onPointerMove: event => {
          if (!drag.current) return
          onChange(drag.current.width + drag.current.x - event.clientX, false, false)
        },
        onPointerUp: finish,
        onPointerCancel: finish,
        onLostPointerCapture: finish,
        onDoubleClick: () => onChange(SHEET_DEFAULT, true, true),
        onKeyDown: event => {
          const step = event.shiftKey ? SHEET_STEP_LARGE : SHEET_STEP
          if (event.key === 'ArrowLeft') { event.preventDefault(); onChange(width + step, true, true) }
          else if (event.key === 'ArrowRight') { event.preventDefault(); onChange(width - step, true, true) }
          else if (event.key === 'Enter' || event.key === 'Home') { event.preventDefault(); onChange(SHEET_DEFAULT, true, true) }
        }
      })
    }

    function DetailSheet({ t, video, source, mediaUrl, playing, width, max, narrow, swap, snapping, onResize, onPlay, onStopPlay, onClose,
      onSummarize, onDownload, onStudio, onLibrary, onCopyLink }) {
      const ref = useRef(null)
      const [swapped] = useState(Boolean(swap))
      useTrap(ref, narrow)
      const summary = video.summary
      const job = video.summaryJob
      const busy = job?.status === 'running' || job?.status === 'queued'
      const local = Boolean(source?.status === 'done' && mediaUrl)
      const observed = video.velocity?.basis === 'observed'
      const stats = ['like', 'coin', 'favorite', 'share', 'comment', 'danmaku'].filter(key => Number.isFinite(video[key]))
      const published = publishedText(t, video.pubdate)
      const tags = video.tags?.length ? h('p', { className: 'vw-sheet-tags' }, video.tags.map(tag => h('span', { key: tag }, tag))) : null
      const metrics = h('dl', { className: 'vw-metrics' },
        h('div', null, h('dt', null, t('ratioLabel')), h('dd', null, Number.isFinite(video.playFanRatio) ? ratioText(video.playFanRatio) : '—', Number.isFinite(video.playFanRatio) ? h('small', null, '×') : null)),
        h('div', null, h('dt', null, t('metricPlay')), h('dd', null, compact(video.play))),
        h('div', { title: observed ? t('velocityObserved', { hours: video.velocity.hours }) : t('velocityLifetime') },
          h('dt', null, t(observed ? 'metricObserved' : 'metricAverage')),
          h('dd', null, video.velocity ? compact(Math.round(video.velocity.perHour)) : '—', video.velocity ? h('small', null, t('perHour')) : null)))
      const note = stats.length || published ? h('p', { className: 'vw-metrics-note' },
        stats.map((key, index) => h(React.Fragment, { key }, index ? ' · ' : '', `${t(`stat.${key}`)} `, h('b', null, compact(video[key])))),
        video.rank ? h(React.Fragment, null, `${stats.length ? ' · ' : ''}`, h('b', null, t('rank', { n: video.rank.now })),
          video.rank.delta ? h('small', { className: video.rank.delta > 0 ? 'vw-rise' : 'vw-fall' }, t(video.rank.delta > 0 ? 'rankUp' : 'rankDown', { n: Math.abs(video.rank.delta) })) : null) : null,
        published ? `${stats.length || video.rank ? ' · ' : ''}${published}` : null) : null
      const contributions = video.heat?.parts ? Object.entries(video.heat.parts).filter(([, value]) => Number.isFinite(value)) : []
      const heaviest = contributions.reduce((best, [, value]) => Math.max(best, value), 0)
      const heat = Number.isFinite(video.heat?.score) ? h('section', { className: 'vw-section vw-heat-panel' },
        h('div', { className: 'vw-section-head' }, h('b', null, t('heatScore')), h('span', { className: 'vw-heat-total' }, String(Math.round(video.heat.score)))),
        contributions.length ? h('div', { className: 'vw-heat-rows' }, contributions.map(([key, value]) => h('div', { key, className: 'vw-heat-row' },
          h('span', null, t(`heat${key[0].toUpperCase()}${key.slice(1)}`)),
          h('i', null, h('em', { style: { width: `${Math.round(value / Math.max(heaviest, 0.0001) * 100)}%` } })),
          h('b', null, value.toFixed(2))))) : null) : null
      const content = h('section', { className: 'vw-section' },
        h('div', { className: 'vw-section-head' },
          h('b', null, t('content')),
          summary ? h('span', { className: `vw-basis${['basisSubtitle', 'basisAsr'].includes(basisKey(summary.basis)) ? ' vw-basis-sub' : ''}`, title: basisTitle(t, summary) },
            t('basisLabel', { basis: basisText(t, summary.basis) })) : null),
        summary ? h('p', { className: 'vw-sheet-summary' }, summary.summary)
          : h('div', { className: 'vw-sheet-empty' },
            h('p', null, job?.status === 'failed' ? failureText(t, job.error, t('summaryFailed')) : t('noSummary')),
            h('button', { className: 'vw-ghost vw-outline', onClick: onSummarize, disabled: busy }, h(Icon, { name: 'spark', size: 13 }), summaryLabel(t, video))))
      const side = summary ? [
        summary.points?.length ? h('section', { key: 'points', className: 'vw-section' },
          h('div', { className: 'vw-section-head' }, h('b', null, t('points'))),
          h('ol', { className: 'vw-points' }, summary.points.map((point, index) => {
            const timed = POINT_TIME.exec(point)
            return h('li', { key: index }, h('span', { className: 'vw-no' }, String(index + 1)),
              timed ? h('span', null, h('time', { className: 'vw-pt-time' }, timed[1]), timed[2]) : h('span', null, point))
          }))) : null,
        summary.angle ? h('section', { key: 'angle', className: 'vw-section' },
          h('div', { className: 'vw-section-head' }, h('b', null, t('angle'))),
          h('p', { className: 'vw-angle' }, summary.angle)) : null,
        summary.visual ? h('section', { key: 'visual', className: 'vw-section' },
          h('div', { className: 'vw-section-head' }, h('b', null, t('visual'))),
          h('p', { className: 'vw-visual' }, summary.visual)) : null,
        summary.official?.summary || summary.official?.outline?.length ? h('details', { key: 'official', className: 'vw-section vw-official' },
          h('summary', null, h('b', null, t('official'))),
          summary.official.summary ? h('p', null, summary.official.summary) : null,
          summary.official.outline?.length ? h('ol', null, summary.official.outline.slice(0, 6).map((section, index) => h('li', { key: index },
            Number.isFinite(section.t) ? h('time', { className: 'vw-pt-time' }, duration(section.t)) : null, section.title || section.parts?.[0]?.text || ''))) : null) : null,
        h(React.Fragment, { key: 'tags' }, tags)
      ] : null
      const pending = isActive(source)
      return h('aside', {
        className: `vw-sheet${snapping ? ' vw-snap' : ''}${swapped ? ' vw-swap' : ''}`, role: 'dialog', 'aria-modal': narrow ? 'true' : 'false', 'aria-label': `${t('detail')} · ${video.title}`,
        tabIndex: -1, ref, 'data-bvid': video.bvid, 'data-dsh-no-drag': '', style: { '--vw-sheet-w': `${width}px` }
      },
      narrow ? null : h(SheetResizer, { t, width, max, onChange: onResize }),
      h('div', { className: 'vw-sheet-head' },
        h('div', { className: 'vw-sheet-cover', 'data-playing': playing ? 'true' : 'false' },
          video.pic ? h('img', { src: video.pic, alt: '', referrerPolicy: 'no-referrer' }) : h('span', { className: 'vw-cover-fallback' }),
          Number.isFinite(video.duration) && !playing ? h('span', { className: 'vw-time' }, duration(video.duration)) : null,
          playing ? h('div', { className: 'vw-sheet-frame', 'data-source': local ? 'local' : 'embed' },
            local ? h('video', { src: mediaUrl, controls: true, autoPlay: true, playsInline: true, 'aria-label': video.title })
              : h('iframe', {
                src: embedUrl(video.bvid), title: video.title, allow: 'autoplay; fullscreen; picture-in-picture',
                allowFullScreen: true, referrerPolicy: 'no-referrer-when-downgrade'
              }))
            : h(React.Fragment, null,
              h('button', { type: 'button', className: 'vw-sheet-play', onClick: onPlay, 'aria-label': `${t('playInline')} · ${t(local ? 'localSource' : 'embedded')}` }, h(Icon, { name: 'play', size: 17 })),
              h('span', { className: 'vw-pl-tip' }, h(Icon, { name: local ? 'film' : 'external', size: 11 }), t(local ? 'localSource' : 'embedded')))),
        h('button', { type: 'button', className: 'vw-sheet-close', onClick: playing ? onStopPlay : onClose, 'aria-label': playing ? t('stopPlay') : t('close') }, h(Icon, { name: 'close', size: 15 })),
        h('div', { className: 'vw-sheet-title' },
          h('h2', { title: video.title }, video.title),
          h('p', { className: 'vw-sheet-by' },
            h('span', null, video.author),
            h('span', { className: 'vw-dot' }),
            h('span', { className: 'vw-num' }, Number.isFinite(video.fans) ? t('fans', { count: compact(video.fans) }) : t('fansUnknown')),
            video.typename ? h(React.Fragment, null, h('span', { className: 'vw-dot' }), h('span', null, video.typename)) : null,
            h('a', { href: bilibiliUrl(video.bvid), target: '_blank', rel: 'noreferrer', title: t('openBilibili') }, h(Icon, { name: 'external', size: 12 }), t('platform.bilibili'))))),
      h('div', { className: `vw-sheet-body${summary ? ' vw-split' : ''}` },
        h('div', { className: 'vw-sb-main' }, metrics, note, heat, content),
        summary ? h('div', { className: 'vw-sb-side' }, side) : tags),
      h('footer', { className: 'vw-sheet-actions' },
        source?.status === 'done' ? h(React.Fragment, null,
          h('button', { className: 'vw-primary', 'data-action': 'studio', onClick: onStudio }, h(Icon, { name: 'scissors', size: 14 }), t('toStudio')),
          h('button', { className: 'vw-ghost vw-outline', 'data-action': 'library', onClick: onLibrary }, h(Icon, { name: 'film', size: 14 }), t('tab.library')))
          : h('button', { className: 'vw-primary', 'data-action': 'download', onClick: onDownload, disabled: pending },
            h(Icon, { name: 'download', size: 14 }), pending ? t('downloadingPct', { value: percent(source.progress) }) : t('downloadToLibrary')),
        h('button', { className: 'vw-icon vw-outline', onClick: onCopyLink, 'aria-label': t('copyLink'), title: t('copyLink') }, h(Icon, { name: 'link', size: 15 }))))
    }
    const STATUS_KEY = { queued: 'renderQueued', running: 'renderRunning', done: 'renderDone', failed: 'renderFailed', cancelled: 'renderCancelled', interrupted: 'renderCancelled' }

    function itemError(t, item) {
      if (item.status === 'interrupted') return t('downloadInterrupted')
      if (item.status === 'cancelled') return t('cancelled')
      return failureText(t, item.error || item.message, t(item.kind === 'render' ? 'error.RENDER_FAILED' : 'error.DOWNLOAD_FAILED'))
    }

    function canRetry(item) {
      return (item.kind === 'render' ? RETRY_RENDER : RETRY_DOWNLOAD).has(item.status)
    }

    function Thumb({ item, children }) {
      return h('span', { className: 'vw-thumb' },
        item.pic ? h('img', { src: item.pic, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' })
          : h('span', { className: 'vw-cover-fallback' }, h(Icon, { name: item.kind === 'render' ? 'scissors' : 'film', size: 16 })),
        children)
    }

    function AssetCard({ t, item, aspect, actions, onOpen, onAction, selectMode = false, picked = false, onToggle }) {
      const done = item.status === 'done'
      const active = isActive(item)
      const failed = !done && !active
      const missing = done && item.exists === false
      const meta = [item.author, Number.isFinite(item.fans) ? t('fansShort', { count: compact(item.fans) }) : null].filter(Boolean).join(' · ')
      const thumb = h(Thumb, { item },
        selectMode ? h('span', { className: 'vw-pick', 'aria-hidden': 'true' }, h(Icon, { name: 'check', size: 11 })) : null,
        h('span', { className: `vw-type${item.kind === 'source' ? ' vw-type-raw' : ''}` }, t(item.kind === 'render' ? 'libRenders' : 'libSources')),
        aspect ? h('span', { className: 'vw-aspect', 'data-aspect': aspect }, aspect) : null,
        done && Number.isFinite(item.duration) ? h('span', { className: 'vw-mini' }, timecode(item.duration)) : null,
        active ? h('span', { className: `vw-feed${item.status === 'queued' ? ' vw-feed-q' : ''}` }, item.status === 'queued' ? t('waiting') : `${percent(item.progress)}%`) : null,
        failed ? h('span', { className: 'vw-feed vw-feed-bad' }, t('needRetry')) : null)
      const info = h('span', { className: 'vw-asset-info' },
        h('b', { title: item.title || '' }, item.title || fileName(item.file) || item.id),
        meta ? h('span', { className: 'vw-m' }, meta) : null,
        h('span', { className: 'vw-m' }, failed ? h('span', { className: 'vw-warn' }, itemError(t, item))
          : missing ? h('span', { className: 'vw-warn' }, t('sourceMissing'))
            : active ? t(item.status === 'queued' ? 'statusQueued' : item.kind === 'render' ? 'renderRunning' : 'statusDownloading')
              : specText(t, item) || t(STATUS_KEY[item.status] || item.status)))
      return h('article', {
        className: 'vw-asset', 'data-asset': item.id, 'data-kind': item.kind, 'data-status': item.status,
        'data-select': selectMode ? 'true' : undefined, 'data-picked': selectMode ? (picked ? 'true' : 'false') : undefined,
        role: selectMode ? 'checkbox' : undefined, 'aria-checked': selectMode ? (picked ? 'true' : 'false') : undefined,
        'aria-label': selectMode ? t('pick', { title: item.title || item.id }) : undefined, tabIndex: selectMode ? 0 : undefined,
        onClick: selectMode ? event => {
          if (event.target.closest?.('button,input,label')) return
          onToggle?.(item)
        } : undefined,
        onKeyDown: selectMode ? event => {
          if ((event.key !== 'Enter' && event.key !== ' ') || event.target !== event.currentTarget) return
          event.preventDefault()
          onToggle?.(item)
        } : undefined
      },
        done && !missing
          ? selectMode ? h('div', { className: 'vw-asset-main' }, thumb, info)
            : h('button', { type: 'button', className: 'vw-asset-main', onClick: () => onOpen(item), 'aria-label': `${t('player')} · ${item.title || item.id}` }, thumb, info)
          : h('div', { className: 'vw-asset-main' }, thumb, info),
        active ? h('div', { className: 'vw-asset-prog' },
          h('i', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent(item.progress), 'aria-label': item.title || item.id }, h('b', { style: { width: `${percent(item.progress)}%` } })),
          h('button', { type: 'button', className: 'vw-asset-act', onClick: () => onAction(item, 'cancel'), 'aria-label': t('cancelDownload'), title: t('cancelDownload') }, h(Icon, { name: 'close', size: 12 }))) : null,
        failed && canRetry(item) ? h('div', { className: 'vw-asset-prog' },
          h('span', { className: 'vw-grow' }),
          h('button', { type: 'button', className: 'vw-ghost vw-asset-retry', onClick: () => onAction(item, 'retry') }, h(Icon, { name: 'refresh', size: 12 }), t('retry'))) : null,
        actions?.length ? h('div', { className: 'vw-asset-acts' }, actions.map(action => h('button', {
          key: action.key, type: 'button', className: 'vw-asset-go', 'data-action': action.key, onClick: action.onClick
        }, h(Icon, { name: action.icon, size: 12 }), action.label))) : null)
    }

    const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ESCAPES[char])
    const DEMAND_KEYS = { question: 'demandQuestion', complaint: 'demandComplaint', request: 'demandRequest', more: 'demandMore', other: 'demandOther' }
    const demandLabel = (t, group) => group.label || t(DEMAND_KEYS[group.tag] || 'demandOther')
    const topicList = data => (Array.isArray(data?.topics) ? data.topics : [])
    const exportDate = now => {
      const date = new Date(now)
      return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
    }

    function buildTopicsHtml({ set, demand, watchName, now } = {}) {
      const demandGroups = demand?.groups || []
      const items = set?.items || []
      const stamp = Number.isFinite(now) ? now : set?.at
      const dateText = Number.isFinite(stamp) ? new Date(stamp).toLocaleString('zh-CN') : ''
      const subtitle = [
        watchName ? `监控：${watchName}` : null,
        `样本 ${Number(set?.digest?.videos ?? demand?.sample?.videos ?? 0)} 条视频`,
        `需求评论 ${Number(demand?.sample?.comments ?? 0)} 条`
      ].filter(Boolean).map(escapeHtml).join(' · ')
      const topics = items.length
        ? items.map(item => {
          const evidence = item.evidence?.length
            ? `<table><thead><tr><th>指标</th><th>数值</th><th>视频</th></tr></thead><tbody>${item.evidence.map(ev =>
              `<tr><td>${escapeHtml(ev.label)}</td><td>${escapeHtml(ev.value)}</td><td>${escapeHtml(ev.bvid)}</td></tr>`).join('')}</tbody></table>`
            : ''
          return `<article><h2>${escapeHtml(item.title)}</h2><p class="format">${escapeHtml(item.format)}</p><p>${escapeHtml(item.why)}</p>${evidence}</article>`
        }).join('')
        : '<p class="muted">没有选题。</p>'
      const groups = demandGroups.filter(group => Number(group.count) > 0).map(group => {
        const quotes = (group.quotes || []).map(quote =>
          `<li><p>${escapeHtml(quote.text)}</p><small>♥ ${escapeHtml(Number(quote.like) || 0)} · ${escapeHtml(quote.title)}</small></li>`).join('')
        return `<section><h3>${escapeHtml(group.label)} <span class="count">${escapeHtml(group.count)}</span></h3><ul>${quotes}</ul></section>`
      }).join('')
      const notes = set?.notes ? `<p class="notes">${escapeHtml(set.notes)}</p>` : ''
      return `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>视频选题</title><style>
body{margin:0;padding:40px 24px;background:#faf9f7;color:#1d1c1a;font:15px/1.65 -apple-system,"PingFang SC","Songti SC",sans-serif}
main{max-width:760px;margin:0 auto}
h1{margin:0 0 8px;font-size:28px;font-weight:400}
.meta{color:#77736d;font-size:13px;margin:0 0 28px}
article{padding:20px 0;border-top:1px solid #e4e0da}
article h2{margin:0;font-size:19px;font-weight:500}
.format{display:inline-block;margin:4px 0 10px;padding:1px 8px;border:1px solid #c9c4bc;border-radius:9px;color:#66625c;font-size:12px}
article p{margin:0 0 10px}
table{border-collapse:collapse;font-size:12.5px;color:#66625c}
th,td{padding:3px 14px 3px 0;text-align:left;border-bottom:1px solid #eeeae4}
th{font-weight:500;color:#8b867f}
section h3{margin:28px 0 8px;font-size:15px}
.count{margin-left:4px;color:#8b867f;font-weight:400}
ul{margin:0;padding:0;list-style:none}
li{padding:8px 0;border-bottom:1px solid #eeeae4}
li p{margin:0}
small{color:#8b867f}
.muted{color:#8b867f}
.notes{margin:0 0 24px;padding:8px 0 8px 14px;border-left:3px solid #4e6e9e;color:#4a4741}
</style></head><body><main><h1>视频选题</h1><p class="meta">${escapeHtml(dateText)} · ${subtitle}</p>${notes}${topics}<h2 style="margin-top:36px">观众需求</h2>${groups || '<p class="muted">没有可用的评论需求。</p>'}</main></body></html>`
    }

    function downloadTopics({ set, demand, watchName }) {
      const now = Date.now()
      const html = buildTopicsHtml({ set, demand, watchName, now })
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `video-topics-${exportDate(now)}.html`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    }

    function DemandPanel({ t, groups, sample, loading }) {
      const shown = (groups || []).filter(group => Number(group.count) > 0 && (group.quotes || []).length)
      return h('aside', { className: 'vw-demand' },
        h('h2', { className: 'vw-demand-head' }, t('demandTitle')),
        sample ? h('p', { className: 'vw-demand-sub' }, t('demandSample', { videos: sample.videos ?? 0, comments: sample.comments ?? 0 })) : null,
        loading ? h('div', { className: 'vw-demand-loading', 'aria-hidden': 'true' }, h('i', null), h('i', null))
          : shown.length ? shown.map(group => h('section', { key: group.tag, className: 'vw-demand-group', 'data-tag': group.tag },
            h('div', { className: 'vw-demand-row' },
              h('span', { className: 'vw-demand-label' }, demandLabel(t, group)),
              h('em', { className: 'vw-demand-count' }, String(group.count))),
            h('ul', { className: 'vw-demand-quotes' }, group.quotes.slice(0, 3).map((quote, index) => h('li', { key: index },
              h('p', { className: 'vw-demand-text', title: quote.text }, quote.text),
              h('small', null, `♥ ${Number(quote.like) || 0}`, h('span', { className: 'vw-demand-src', title: quote.title || '' }, quote.title || '')))))))
          : h('p', { className: 'vw-demand-empty' }, t('demandEmpty')))
    }

    const CROSS_THUMB = /^https:\/\/[^\s]+$/

    /** Reddit rows carry no image, and remote thumbnails can expire; both fall back to the same frame. */
    function CrossThumb({ thumbnail }) {
      const [broken, setBroken] = useState(false)
      const show = thumbnail && CROSS_THUMB.test(thumbnail) && !broken
      return h('span', { className: `vw-cross-thumb${show ? '' : ' vw-cross-thumb-empty'}`, 'data-thumb': show ? 'image' : 'empty' },
        show
          ? h('img', {
            src: thumbnail, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer',
            onError: () => setBroken(true)
          })
          : h(Icon, { name: 'play', size: 16 }),
        h('i', { className: 'vw-cross-thumb-play', 'aria-hidden': 'true' }, h(Icon, { name: 'play', size: 9 })))
    }

    function CrossPanel({ t, seed, onConfig }) {
      const [query, setQuery] = useState(seed || '')
      const [state, setState] = useState({ loading: false, error: null, result: null })
      const [access, setAccess] = useState({ ready: false, monid: false, ytdlp: false })
      const alive = useRef(true)
      useEffect(() => {
        alive.current = true
        request('/cross/status')
          .then(reply => { if (alive.current) setAccess({ ready: true, monid: Boolean(reply?.monid), ytdlp: Boolean(reply?.ytdlp) }) })
          .catch(() => { if (alive.current) setAccess(current => ({ ...current, ready: true })) })
        return () => { alive.current = false }
      }, [])
      const search = async () => {
        const clean = query.trim()
        if (!clean) { setState({ loading: false, error: 'CROSS_QUERY_REQUIRED', result: null }); return }
        setState(current => ({ ...current, loading: true, error: null }))
        try {
          const reply = await request(`/cross?q=${encodeURIComponent(clean.slice(0, 120))}&limit=8`)
          if (alive.current) setState({ loading: false, error: null, result: reply })
        } catch (failure) { if (alive.current) setState({ loading: false, error: failure?.code || 'CROSS_FAILED', result: null }) }
      }
      const groups = state.result?.groups || []
      const blocked = groups.filter(group => group.error === 'CROSS_KEY_REQUIRED').map(group => group.platform)
      const needsKey = state.result && !state.result.monid && blocked.length > 0
      const rows = platform => {
        const group = groups.find(entry => entry.platform === platform)
        if (!group) return []
        if (group.error === 'CROSS_QUERY_REQUIRED') return []
        return Array.isArray(group.items) ? group.items.slice(0, 5) : []
      }
      const note = group => {
        if (!group) return ''
        if (group.error === 'CROSS_KEY_REQUIRED') return ''
        return t('crossNoHit')
      }
      return h('section', { className: 'vw-cross', 'aria-label': t('crossTitle') },
        h('header', { className: 'vw-cross-head' },
          h('div', { className: 'vw-cross-title' },
            h('h2', null, t('crossTitle')),
            h('p', { className: 'vw-note' }, t('crossHint'))),
          h('span', { className: 'vw-grow' }),
          h('div', { className: 'vw-cross-form' },
            h('label', { className: 'vw-searchbox vw-cross-search' }, h(Icon, { name: 'search', size: 14 }),
              h('input', {
                type: 'search', className: 'vw-search', maxLength: 120, value: query,
                placeholder: t('crossSearch'), 'aria-label': t('crossSearch'),
                onChange: event => setQuery(event.target.value),
                onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); void search() } }
              })),
            h('button', { type: 'button', className: 'vw-soft', disabled: state.loading, onClick: search },
              h(Icon, { name: state.loading ? 'refresh' : 'radar', size: 14 }),
              h('span', null, state.loading ? t('drafting') : t('crossRefresh')))),
          onConfig ? h('button', { type: 'button', className: 'vw-icon vw-square', title: t('monid'), 'aria-label': t('monid'), onClick: onConfig }, h(Icon, { name: 'gear', size: 15 })) : null),
        needsKey ? h('div', { className: 'vw-cross-lock', role: 'note' },
          h(Icon, { name: 'link', size: 14 }),
          h('span', null, t('crossUnlock')),
          onConfig ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onConfig }, t('crossConfig')) : null) : null,
        state.error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, state.error, t('crossFailed'))) : null,
        h('div', { className: 'vw-cross-grid', 'data-state': state.loading ? 'loading' : groups.length ? 'ready' : 'idle' },
          Object.keys(CROSS_LABELS).map(platform => {
            const items = rows(platform)
            const group = groups.find(entry => entry.platform === platform)
            const list = items.length
              ? h('ul', { className: 'vw-cross-list' }, items.map(item => h('li', { key: item.id || item.url },
                h('a', { href: item.url, target: '_blank', rel: 'noreferrer noopener', title: item.title },
                  h(CrossThumb, { thumbnail: item.thumbnail }),
                  h('span', { className: 'vw-cross-text' },
                    h('span', { className: 'vw-cross-item-title' }, item.title),
                    h('span', { className: 'vw-cross-meta' },
                      item.play !== null && item.play !== undefined ? h('em', null, `${crossNumber(item.play)} ${platform === 'reddit' ? '赞' : '播放'}`) : null,
                      item.duration ? h('i', null, t('crossDuration', { n: item.duration })) : null,
                      item.comments ? h('i', null, `💬 ${crossNumber(item.comments)}`) : null),
                    item.author ? h('small', null, t('crossBy', { name: item.author })) : null)))))
              : h('p', { className: 'vw-cross-empty' }, groups.length ? note(group) : t('crossEmpty'))
            return h('section', { key: platform, className: 'vw-cross-col', 'data-platform': platform },
              h('header', { className: 'vw-cross-col-head' },
                h('b', null, CROSS_LABELS[platform]),
                h('span', { className: 'vw-grow' }),
                items.length ? h('small', null, String(items.length)) : null),
              state.loading
                ? h('div', { className: 'vw-cross-skel', 'aria-hidden': 'true' }, h('i', null), h('i', null), h('i', null))
                : list)
          })))
    }

    const TC_STRIP = [
      { id: 'x', label: 'X' },
      { id: 'youtube', label: 'YouTube' },
      { id: 'tiktok', label: 'TikTok' },
      { id: 'reddit', label: 'Reddit' }
    ]
    const TC_FILTERS = ['all', 'up', 'video', 'goods', 'untried']
    const TC_DOTS = [['x', 'X'], ['youtube', 'Y'], ['tiktok', 'T'], ['reddit', 'R']]
    const TC_MARK = { x: 'X', youtube: 'Y', tiktok: 'T', reddit: 'R' }
    const TC_NAMES = { x: 'X', youtube: 'YouTube', tiktok: 'TikTok', reddit: 'Reddit' }
    const tcPlatformName = (t, id) => {
      const name = TC_NAMES[String(id || '').toLowerCase()]
      if (!name) return String(id || '')
      return name.startsWith('tc') ? t(name) : name
    }
    const tcNumber = value => crossNumber(value, { space: false, precise: true })
    const tcCount = value => tcNumber(value) || '—'

    function tcMs(value) {
      if (typeof value === 'number' && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value
      if (!value) return null
      const parsed = Date.parse(String(value))
      return Number.isFinite(parsed) ? parsed : null
    }

    function tcDate(value) {
      const ms = tcMs(value)
      if (ms === null) return null
      const date = new Date(ms)
      if (Number.isNaN(date.getTime())) return null
      return {
        day: `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
        time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      }
    }

    function tcHandle(item) {
      if (item?.handle) return String(item.handle)
      try {
        const url = new URL(String(item?.url || ''))
        const parts = url.pathname.split('/').filter(Boolean)
        if (/(^|\.)(x|twitter)\.com$/.test(url.hostname)) return parts[0] ? `@${parts[0]}` : ''
        if (url.hostname.endsWith('tiktok.com')) return parts[0] ? (parts[0].startsWith('@') ? parts[0] : `@${parts[0]}`) : ''
        if (url.hostname.endsWith('reddit.com')) return parts.slice(0, 2).join('/')
        if (url.hostname.endsWith('youtube.com') || url.hostname === 'youtu.be') return parts[0] || ''
        return url.hostname.replace(/^www\./, '')
      } catch { return '' }
    }

    function tcTotals(topic) {
      const metrics = topic?.metrics && typeof topic.metrics === 'object' ? topic.metrics : {}
      const reps = Array.isArray(topic?.representative) ? topic.representative : []
      const sum = key => {
        let total = 0
        let seen = false
        for (const item of reps) {
          /** `Number(null)` is 0, which would turn "not reported" into a real zero. */
          const raw = item?.[key]
          if (raw === null || raw === undefined || raw === '') continue
          const value = Number(raw)
          if (Number.isFinite(value)) { total += value; seen = true }
        }
        return seen ? total : null
      }
      const pick = (...values) => values.find(value => Number.isFinite(value)) ?? null
      return {
        reads: pick(metrics.reads, topic?.reads, metrics.play, topic?.play, sum('play')),
        likes: pick(metrics.likes, metrics.saves, metrics.favorites, topic?.likes, topic?.saves, sum('likes')),
        posters: pick(metrics.posters, metrics.authors, topic?.posters, reps.length || null)
      }
    }

    /** The busiest platform decides the placeholder mark; representative[0] covers topics without counts. */
    function tcTopPlatform(topic) {
      const coverage = topic?.coverage && typeof topic.coverage === 'object' ? topic.coverage : {}
      let best = null
      let bestCount = 0
      for (const [id] of TC_DOTS) {
        const count = Number(coverage[id])
        if (Number.isFinite(count) && count > bestCount) { best = id; bestCount = count }
      }
      if (best) return best
      const rep = Array.isArray(topic?.representative) ? topic.representative.find(item => item?.platform) : null
      return rep ? String(rep.platform).toLowerCase() : null
    }

    async function copyText(text) {
      try {
        if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true }
      } catch {
        // Clipboard API can be denied (no focus, permissions); fall through to the textarea copy.
      }
      try {
        const area = document.createElement('textarea')
        area.value = text
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        const done = document.execCommand?.('copy')
        area.remove()
        return Boolean(done)
      } catch { return false }
    }

    const TC_DEFAULT_SOURCES = ['x', 'youtube', 'tiktok', 'reddit']
    const tcSourceList = sources => Array.isArray(sources) && sources.length ? sources : TC_DEFAULT_SOURCES

    /**
     * One lane, one line. `state` is what the line says; the count is only interesting when the lane ran.
     * A lane that is off is a setting, a lane that needs a key is a setup problem, and an empty lane is data.
     */
    function topicLaneState(t, platform, stat, on) {
      if (on === false) return { state: 'off', text: t('tcLaneOff'), detail: t('tcLaneOff') }
      if (!stat) return { state: 'idle', text: t('tcStatusOff'), detail: '' }
      const failed = stat.error === 'CROSS_TIMEOUT' ? { text: t('tcLaneTimeoutShort'), detail: t('tcLaneTimeout') }
        : stat.error === 'CROSS_QUOTA' ? { text: t('tcLaneQuotaShort'), detail: t('tcLaneQuota') }
          : stat.error === 'CROSS_KEY_REQUIRED' ? { text: t('tcLaneNeedKey'), detail: t('tcLaneNeedKey') }
            : stat.error ? { text: t('tcLaneFailedShort'), detail: t('tcLaneFailed') } : null
      if (failed) return { state: stat.error === 'CROSS_KEY_REQUIRED' ? 'key' : 'error', ...failed }
      const count = Number(stat.count)
      const fetched = Number(stat.fetched)
      if (Number.isFinite(count) && count > 0) {
        const volume = platform.id === 'reddit' ? stat.likes ?? stat.plays : stat.plays ?? stat.likes
        const unit = stat.unit === '赞' ? t('tcLike') : t('tcPlay')
        return {
          state: 'ok', text: t('tcItems', { n: tcNumber(count) }),
          detail: [
            Number.isFinite(volume) ? t('tcLaneVolume', { n: tcNumber(volume), unit }) : null,
            stat.topTitle || null
          ].filter(Boolean).join(' · ')
        }
      }
      if (Number.isFinite(fetched) && fetched > 0) return { state: 'empty', text: t('tcNoRelevant'), detail: t('tcFetchedUnused', { n: tcNumber(fetched) }) }
      return { state: 'empty', text: t('tcNoRelevant'), detail: t('tcTopEmpty') }
    }

    /** The board's provenance: which lanes fed it and how much each brought. Settings live one tap away. */
    function TopicLaneSummary({ t, stats, sources, open, onOpen }) {
      const byPlatform = new Map((Array.isArray(stats) ? stats : []).map(stat => [stat?.platform, stat]))
      const picked = tcSourceList(sources)
      return h('div', { className: 'vw-tc-lanes' },
        h('span', { className: 'vw-tc-lanes-label', title: t('tcBoardHint') }, t('tcLaneLabel')),
        h('ul', { className: 'vw-tc-lane-list' }, TC_STRIP.map(platform => {
          const lane = topicLaneState(t, platform, byPlatform.get(platform.id), picked.includes(platform.id))
          return h('li', {
            key: platform.id, className: 'vw-tc-lane', 'data-platform': platform.id, 'data-state': lane.state,
            title: lane.detail || undefined
          },
            h('b', null, platform.label),
            lane.text ? h('span', null, lane.text) : null)
        })),
        h('button', {
          type: 'button', className: 'vw-tc-lane-toggle', 'aria-expanded': open ? 'true' : 'false',
          'aria-controls': 'vw-tc-lane-panel', onClick: onOpen
        }, h(Icon, { name: 'gear', size: 12 }), t('tcLaneSettings')))
    }

    function TopicLaneSettings({ t, stats, sources, onSettings, onToggle, keepOne }) {
      const byPlatform = new Map((Array.isArray(stats) ? stats : []).map(stat => [stat?.platform, stat]))
      const picked = tcSourceList(sources)
      return h('div', { className: 'vw-tc-lane-panel', id: 'vw-tc-lane-panel' },
        TC_STRIP.map(platform => {
          const on = picked.includes(platform.id)
          const lane = topicLaneState(t, platform, byPlatform.get(platform.id), on)
          return h('label', {
            key: platform.id, className: 'vw-tc-lane-opt', 'data-state': lane.state,
            title: lane.detail || undefined
          },
            h('input', {
              type: 'checkbox', checked: on, disabled: on && keepOne,
              onChange: () => onToggle?.(platform.id)
            }),
            h('b', null, platform.label),
            h('span', { className: 'vw-tc-lane-opt-state' }, lane.text || t('tcStatusOff')),
            lane.state === 'key' ? h('button', {
              type: 'button', className: 'vw-tc-link', onClick: event => { event.preventDefault(); onSettings?.() }
            }, t('tcConfigure')) : null)
        }),
        h('p', { className: 'vw-tc-lane-panel-foot' },
          keepOne ? t('tcLaneKeepOne') : t('tcLaneSettingsHint')))
    }

    function TopicScope({ t, brief, onBrief, canScan, scanning, onScan, calls }) {
      const ready = Boolean(brief.positioning.trim())
      const [briefOpen, setBriefOpen] = useState(false)
      return h('section', { className: 'vw-tc-scope', 'data-lane': 'direction' },
        h('div', { className: 'vw-tc-step' }, h('i', null, '1'), h('span', null, t('tcStep1'))),
        h('div', { className: 'vw-tc-ask' },
          h('label', { className: 'vw-tc-ask-main' },
            h('span', { className: 'vw-tc-ask-label' }, t('tcDirectionLabel')),
            h('input', {
              type: 'text', maxLength: 120, value: brief.positioning, placeholder: t('tcDirectionEmpty'),
              'aria-label': t('tcDirectionLabel'),
              onChange: event => onBrief({ ...brief, positioning: event.target.value }),
              onKeyDown: event => { if (event.key === 'Enter' && canScan && !scanning) onScan() }
            })),
          h('button', {
            type: 'button', className: 'vw-primary vw-tc-scan', disabled: !canScan || scanning,
            title: !ready ? t('tcNeedQuery') : undefined, onClick: onScan
          },
            h(Icon, { name: scanning ? 'refresh' : 'spark', size: 14 }),
            h('span', null, scanning ? t('tcScanning') : t('tcScan')))),
        h('div', { className: 'vw-tc-ask-foot' },
          h('button', {
            type: 'button', className: 'vw-tc-more', 'aria-expanded': briefOpen ? 'true' : 'false',
            onClick: () => setBriefOpen(open => !open)
          }, h(Icon, { name: 'chevron', size: 12 }), briefOpen ? t('tcBriefLess') : t('tcBriefMore')),
          h('small', { className: 'vw-tc-aside' },
            ready ? t('tcScanHint', { calls: Number.isFinite(calls) ? calls : 6 }) : t('tcNeedQuery'))),
        briefOpen ? h('div', { className: 'vw-tc-brief' },
          h('label', { className: 'vw-tc-field' }, h('span', null, t('tcTargets')),
            h('input', {
              type: 'text', maxLength: 200, value: brief.targets, placeholder: t('tcTargetsPlaceholder'),
              'aria-label': t('tcTargets'),
              onChange: event => onBrief({ ...brief, targets: event.target.value })
            })),
          h('small', { className: 'vw-tc-aside' }, t('tcBriefNote'))) : null)
    }

    function TopicFilters({ t, value, onChange }) {
      const key = id => `tcFilter${id[0].toUpperCase()}${id.slice(1)}`
      return h('div', { className: 'vw-tc-filters' },
        h('div', { className: 'vw-tc-step' }, h('i', null, '2'), h('span', null, t('tcStep2'))),
        h('div', { className: 'vw-tc-chips', role: 'group', 'aria-label': t('tcStep2') }, TC_FILTERS.map(id => h('button', {
          key: id, type: 'button', className: 'vw-tc-chip-btn', 'aria-pressed': value === id ? 'true' : 'false',
          onClick: () => onChange(id)
        }, t(key(id)))))
      )
    }

    function TopicRow({ t, topic, rank, max, selected, onSelect }) {
      const totals = tcTotals(topic)
      const top = tcTopPlatform(topic)
      const mark = TC_MARK[top] || '·'
      const day = tcDate(topic.updatedAt)?.day
      const heat = Number(topic.heat)
      const ratio = Number.isFinite(heat) && max > 0 ? Math.max(5, Math.min(100, Math.round(heat / max * 100))) : 0
      const metrics = [
        Number.isFinite(totals.reads) ? t('tcRead', { n: tcNumber(totals.reads) }) : null,
        Number.isFinite(totals.likes) ? t('tcSaved', { n: tcNumber(totals.likes) }) : null,
        Number.isFinite(totals.posters) ? t('tcPosters', { n: String(totals.posters) }) : null
      ].filter(Boolean)
      const trendTag = { up: t('tcTrendUp'), fresh: t('tcTrendFresh') }[String(topic.trend || '')] || t('tcTrendHot')
      return h('button', {
        type: 'button', className: `vw-tc-row${selected ? ' vw-tc-row-on' : ''}`,
        'aria-pressed': selected ? 'true' : 'false', onClick: onSelect
      },
        h('span', { className: 'vw-tc-rank' }, String(rank + 1).padStart(2, '0')),
        h('span', { className: 'vw-tc-thumb', title: topic.title || undefined },
          topic.cover ? h(CrossThumb, { thumbnail: topic.cover })
            : h('span', { className: 'vw-tc-thumb-empty', 'aria-hidden': 'true' }, mark)),
        h('span', { className: 'vw-tc-row-main' },
          h('span', { className: 'vw-tc-row-title' },
            top ? h('em', { className: 'vw-tc-src-tag', 'data-src': top }, `${tcPlatformName(t, top)} · ${trendTag}`) : null,
            topic.title || t('tcUntitled')),
          selected ? h('span', { className: 'vw-tc-heatbar', 'aria-hidden': 'true' }, h('i', { style: { width: `${ratio}%` } })) : null,
          metrics.length || day ? h('span', { className: 'vw-tc-meta' },
            metrics.length ? h('span', { className: 'vw-tc-metric' }, metrics.join(' · ')) : null,
            h('span', { className: 'vw-tc-dots', 'aria-hidden': 'true' }, TC_DOTS.map(([id, mark]) => h('i', {
              key: id, className: 'vw-tc-dot', 'data-on': topic.coverage?.[id] ? 'true' : 'false', title: tcPlatformName(t, id)
            }, mark))),
            day ? h('span', null, t('tcStoppedAt', { day })) : null) : null),
        h('span', { className: 'vw-tc-heat' },
          h('b', null, Number.isFinite(heat) ? tcNumber(heat) : '—'),
          h('small', null, t('tcHeat'))))
    }

    function TopicDetail({ t, topic, rank, quota, calls, onCopy, onCopyWechat, onMake, onNotify, onPlan }) {
      const [breaks, setBreaks] = useState({})
      const [openRep, setOpenRep] = useState('')
      const alive = useRef(true)
      useEffect(() => {
        alive.current = true
        return () => { alive.current = false }
      }, [])
      const patchBreak = (url, value) => setBreaks(current => ({ ...current, [url]: value }))
      const errorText = code => {
        const key = `error.${code || 'BREAKDOWN_FAILED'}`
        const text = t(key)
        return text === key ? t('error.BREAKDOWN_FAILED') : text
      }
      /**
       * The source is read on the host (yt-dlp), then broken down by the default model. A blocked source
       * still returns a result from public data, so the row never dead-ends.
       */
      const runBreak = async (item, { retry = false } = {}) => {
        const url = String(item?.url || '')
        if (!url) return
        if (!retry && openRep === url) { setOpenRep(''); return }
        setOpenRep(url)
        const known = breaks[url]
        if (!retry && known && known.status !== 'failed') return
        patchBreak(url, { status: 'queued', stage: 'meta' })
        try {
          const posted = await request('/topic-center/breakdown', {
            method: 'POST',
            body: {
              url,
              item: {
                platform: item.platform, title: item.title, author: item.author,
                play: item.play, likes: item.likes, comments: item.comments
              }
            }
          })
          let state = posted?.breakdown || { status: 'running', stage: 'meta' }
          patchBreak(url, state)
          for (let tick = 0; tick < 150 && state.status !== 'done' && state.status !== 'failed'; tick += 1) {
            await new Promise(resolve => setTimeout(resolve, 1200))
            if (!alive.current) return
            const polled = await request(`/topic-center/breakdown?url=${encodeURIComponent(url)}`)
            state = polled?.breakdown || state
            patchBreak(url, state)
          }
          if (state.status !== 'done' && state.status !== 'failed') patchBreak(url, { status: 'failed', error: 'BREAKDOWN_TIMEOUT' })
        } catch (error) {
          if (alive.current) patchBreak(url, { status: 'failed', error: error?.code || 'UNAVAILABLE' })
        }
      }
      const copyBreak = async (state, url) => {
        const result = state?.result || {}
        const timeline = Array.isArray(result.timeline) ? result.timeline : []
        const highlights = Array.isArray(result.highlights) ? result.highlights : []
        const shoot = Array.isArray(result.shoot) ? result.shoot : []
        const text = [
          result.title || '',
          result.hook ? `${t('tcBreakHook')}：${result.hook}` : '',
          timeline.length ? `${t('tcBreakTimeline')}\n${timeline.map(point => `${point.t ? `${point.t} ` : ''}${point.label}${point.note ? ` — ${point.note}` : ''}`).join('\n')}` : '',
          highlights.length ? `${t('tcBreakHighlights')}\n${highlights.map(point => `${point.t ? `${point.t} ` : ''}${point.why}`).join('\n')}` : '',
          result.visual ? `${t('tcBreakVisual')}：${result.visual}` : '',
          result.why ? `${t('tcBreakWhy')}：${result.why}` : '',
          shoot.length ? `${t('tcBreakShoot')}\n${shoot.map((line, index) => `${index + 1}. ${line}`).join('\n')}` : '',
          url
        ].filter(Boolean).join('\n\n')
        onNotify?.((await copyText(text)) ? t('tcBreakCopied') : t('tcCopyFailed'))
      }
      const breakPanel = (item, url, state) => {
        const result = state?.result || {}
        const timeline = Array.isArray(result.timeline) ? result.timeline : []
        const highlights = Array.isArray(result.highlights) ? result.highlights : []
        const shoot = Array.isArray(result.shoot) ? result.shoot : []
        const basis = Array.isArray(result.basis) ? result.basis : []
        if (!state || state.status === 'queued' || state.status === 'running') {
          const stage = { meta: t('tcBreakStageMeta'), subs: t('tcBreakStageSubs'), model: t('tcBreakStageModel') }[state?.stage] || t('tcBreakStageMeta')
          return h('div', { className: 'vw-tc-break', 'data-state': 'running', role: 'status', 'aria-live': 'polite' },
            h('span', { className: 'vw-tc-break-stage' }, h('i', { 'aria-hidden': 'true' }), stage),
            h('span', { className: 'vw-tc-break-bar', 'aria-hidden': 'true' }))
        }
        if (state.status === 'failed') {
          return h('div', { className: 'vw-tc-break', 'data-state': 'failed', role: 'status' },
            h('p', { className: 'vw-tc-break-fact' }, errorText(state.error)),
            h('button', { type: 'button', className: 'vw-tc-break-act', onClick: () => void runBreak(item, { retry: true }) }, t('tcBreakRetry')))
        }
        return h('div', { className: 'vw-tc-break', 'data-state': 'done' },
          basis.includes('subs') ? null : h('p', { className: 'vw-tc-break-note' }, t('tcBreakPublic')),
          result.hook ? h('p', { className: 'vw-tc-break-hook' }, h('b', null, t('tcBreakHook')), h('span', null, result.hook)) : null,
          timeline.length ? h('div', { className: 'vw-tc-break-sec' },
            h('h4', null, t('tcBreakTimeline')),
            h('ol', { className: 'vw-tc-break-steps' }, timeline.map((point, at) => h('li', { key: at },
              h('time', null, point.t || '—'),
              h('span', null, h('b', null, point.label), point.note ? h('em', null, point.note) : null))))) : null,
          highlights.length ? h('div', { className: 'vw-tc-break-sec' },
            h('h4', null, t('tcBreakHighlights')),
            h('ul', { className: 'vw-tc-break-peaks' }, highlights.map((point, at) => h('li', { key: at },
              h('time', null, point.t || '—'), h('span', null, point.why))))) : null,
          result.visual ? h('p', { className: 'vw-tc-break-fact' }, h('b', null, t('tcBreakVisual')), result.visual) : null,
          result.why ? h('p', { className: 'vw-tc-break-fact' }, h('b', null, t('tcBreakWhy')), result.why) : null,
          shoot.length ? h('div', { className: 'vw-tc-break-sec' },
            h('h4', null, t('tcBreakShoot')),
            h('ol', { className: 'vw-tc-break-shoot' }, shoot.map((line, at) => h('li', { key: at }, line)))) : null,
          h('div', { className: 'vw-tc-break-foot' },
            onPlan ? h('button', { type: 'button', className: 'vw-tc-break-act', 'data-action': 'plan', onClick: () => onPlan({ ...result, url }) },
              h(Icon, { name: 'scissors', size: 11 }), t('planFromBreakdown')) : null,
            h('button', { type: 'button', className: 'vw-tc-break-act', onClick: () => void copyBreak(state, url) }, t('tcBreakCopy')),
            result.model ? h('small', null, String(result.model)) : null))
      }
      if (!topic) {
        return h('aside', { className: 'vw-tc-detail vw-tc-detail-empty' }, h('p', { className: 'vw-tc-note' }, t('tcDetailEmpty')))
      }
      const reps = (Array.isArray(topic.representative) ? topic.representative : []).slice(0, 4)
      const angles = (Array.isArray(topic.angles) ? topic.angles : []).map(String).filter(Boolean)
      const questions = (Array.isArray(topic.questions) ? topic.questions : []).map(String).filter(Boolean)
      const related = (Array.isArray(topic.related) ? topic.related : []).slice(0, 4)
      const tags = (Array.isArray(topic.tags) ? topic.tags : []).slice(0, 4)
      /** `ratio` is likes per play, so it reads as a rate; under 0.1% rounds to nothing useful and is hidden. */
      const likeRate = value => {
        const percent = value * 100
        return percent >= 0.1 ? t('tcLikeRate', { value: percent >= 10 ? Math.round(percent) : percent.toFixed(1) }) : null
      }
      return h('aside', { className: 'vw-tc-detail', 'aria-label': topic.title || t('tcUntitled') },
        h('header', { className: 'vw-tc-detail-head' },
          h('h2', null,
            h('span', { className: 'vw-tc-detail-kicker' }, `#${rank + 1}`),
            h('span', null, topic.title || t('tcUntitled'))),
          tags.length ? h('div', { className: 'vw-tc-tags' }, tags.map((tag, index) => h('span', { key: index, className: 'vw-tc-tag' }, String(tag)))) : null),
        topic.why ? h('p', { className: 'vw-tc-why' }, h('b', null, t('tcWhyLabel')), topic.why) : null,
        onMake ? h('div', { className: 'vw-tc-take' },
          h('button', { type: 'button', className: 'vw-primary vw-tc-make-main', 'data-action': 'make', onClick: onMake },
            h(Icon, { name: 'plus', size: 14 }), t('proj.fromTopic')),
          h('small', null, t('tcPickHint'))) : null,
        h('div', { className: 'vw-tc-actions' },
          h('button', { type: 'button', className: 'vw-tc-act', onClick: () => onCopy('short') },
            h(Icon, { name: 'doc', size: 13 }), t('tcMakeShort')),
          h('button', { type: 'button', className: 'vw-tc-act', onClick: () => onCopy('long') },
            h(Icon, { name: 'doc', size: 13 }), t('tcMakeLong')),
          h('button', { type: 'button', className: 'vw-tc-act', onClick: () => onCopy('business') },
            h(Icon, { name: 'copy', size: 13 }), t('tcCopyBiz')),
          h('button', { type: 'button', className: 'vw-tc-act', onClick: () => onCopyWechat() },
            h(Icon, { name: 'copy', size: 13 }), t('tcCopyWechat'))),
        h('section', { className: 'vw-tc-sec' },
          h('h3', null, t('tcRepresentative'), reps.length ? h('em', null, String(reps.length)) : null),
          reps.length ? h('div', { className: 'vw-tc-reps' }, reps.map((item, index) => {
            const platform = String(item?.platform || '').toLowerCase()
            const isX = platform === 'x' || platform === 'twitter'
            const published = tcDate(item?.publishedAt)?.day
            const metrics = [
              Number.isFinite(item?.play) ? t('tcPlays', { n: tcNumber(item.play) }) : null,
              Number.isFinite(item?.likes) ? `${t('tcLike')} ${tcNumber(item.likes)}` : null,
              Number.isFinite(item?.comments) ? `${t('tcComment')} ${tcNumber(item.comments)}` : null,
              published
            ].filter(Boolean)
            const handle = tcHandle(item)
            const author = [String(item?.author || '').trim(), handle].filter(Boolean)
              .filter((part, at, all) => at === 0 || part.replace(/^@/, '') !== String(all[0]).replace(/^@/, ''))
              .join(' · ') || tcPlatformName(t, item?.platform)
            const url = String(item?.url || '')
            const state = url ? breaks[url] : null
            const opened = Boolean(url) && openRep === url
            return h('div', { key: url || index, className: 'vw-tc-rep-box', 'data-open': opened ? 'true' : 'false' },
              h('a', {
                className: 'vw-tc-rep', href: url || undefined, target: '_blank',
                rel: 'noreferrer noopener', title: item?.title || t('tcOpenLink'), 'data-nothumb': isX ? 'true' : 'false'
              },
                isX ? null : h(CrossThumb, { thumbnail: item?.thumbnail }),
                h('span', { className: 'vw-tc-rep-body' },
                  h('span', { className: 'vw-tc-rep-title' }, item?.title || t('tcUntitled')),
                  author ? h('span', { className: 'vw-tc-rep-author' }, author) : null,
                  metrics.length ? h('span', { className: 'vw-tc-rep-meta' }, metrics.map((text, at) => h('i', { key: at }, text))) : null)),
              url ? h('button', {
                type: 'button', className: 'vw-tc-break-btn', 'data-state': state?.status || 'idle',
                'aria-expanded': opened ? 'true' : 'false', onClick: () => void runBreak(item)
              }, opened ? t('tcBreakClose') : t('tcBreak')) : null,
              opened ? breakPanel(item, url, state) : null)
          })) : h('p', { className: 'vw-tc-note' }, t('tcNoRep'))),
        angles.length ? h('section', { className: 'vw-tc-sec' },
          h('h3', null, t('tcAngles')),
          h('ol', { className: 'vw-tc-angles' }, angles.map((text, index) => h('li', { key: index }, text)))) : null,
        questions.length ? h('section', { className: 'vw-tc-sec' },
          h('h3', null, t('tcQuestions')),
          h('ul', { className: 'vw-tc-questions' }, questions.map((text, index) => h('li', { key: index }, text)))) : null,
        related.length ? h('section', { className: 'vw-tc-sec' },
          h('h3', null, t('tcCovers')),
          h('div', { className: 'vw-tc-covers' }, related.map((item, index) => h('a', {
            key: item?.url || index, className: 'vw-tc-cover', href: item?.url || undefined, target: '_blank',
            rel: 'noreferrer noopener', title: item?.title || t('tcOpenLink')
          },
            h(CrossThumb, { thumbnail: item?.thumbnail }),
            h('span', { className: 'vw-tc-cover-meta' },
              h('b', null, tcCount(item?.play)),
              Number.isFinite(item?.ratio) && item.ratio > 0 && likeRate(item.ratio) ? h('i', null, likeRate(item.ratio)) : null))))) : null,
        h('p', { className: 'vw-tc-quota' }, t('tcQuota', {
          hour: Number.isFinite(quota?.hour) ? quota.hour : 50,
          day: Number.isFinite(quota?.day) ? quota.day : 200,
          calls: Number.isFinite(calls) ? calls : 6
        })))
    }

    function TopicsView({ t, data, latestSet, drafting, onDraft, watchId, onOpenVideo, onBoard, notify, onSettings, onMakeTopic, onBreakdownPlan }) {
      const [focus, setFocus] = useState('')
      const [error, setError] = useState(null)
      const [demand, setDemand] = useState({ groups: [], sample: null, warnings: [] })
      const [demandLoading, setDemandLoading] = useState(true)
      const [legacyOpen, setLegacyOpen] = useState(false)
      const [brief, setBrief] = useState({ positioning: '', targets: '' })
      const [filter, setFilter] = useState('all')
      const [selectedId, setSelectedId] = useState(null)
      const [details, setDetails] = useState({})
      const [laneOpen, setLaneOpen] = useState(false)
      const alive = useRef(true)
      const briefTouched = useRef(false)
      const targetsSeeded = useRef(false)
      const center = useTopicCenter({ enabled: true })
      const scope = watchId || latestSet?.watchId || ''
      const loadDemand = useCallback(async () => {
        setDemandLoading(true)
        try {
          const reply = await request(`/demand?watchId=${encodeURIComponent(scope)}&limit=6`)
          if (alive.current) setDemand({ groups: reply?.groups || [], sample: reply?.sample || null, warnings: reply?.warnings || [] })
        } catch { if (alive.current) setDemand({ groups: [], sample: null, warnings: [] }) } finally { if (alive.current) setDemandLoading(false) }
      }, [scope])
      useEffect(() => {
        alive.current = true
        void loadDemand()
        return () => { alive.current = false }
      }, [loadDemand])
      const reloadLegacy = async () => { await data.reload(); await loadDemand() }
      const draftLegacy = async () => {
        setError(null)
        try {
          await onDraft({ watchId: scope || null, focus: focus.trim().slice(0, 200) })
          await loadDemand()
        } catch (failure) { setError(failure?.code || 'TOPICS_FAILED') }
      }
      const exportAll = () => {
        if (!latestSet) return
        downloadTopics({ set: latestSet, demand, watchName: data.watchName })
        notify?.(t('exportDone'))
      }
      const board = data.board
      const busy = drafting
      const items = latestSet?.items || []
      const snapshot = center.snapshot

      useEffect(() => {
        if (!center.ready) return
        const query = String(snapshot?.source?.query || '').trim()
        const seed = query || String(data.watchName || '').trim()
        if (briefTouched.current || !seed) return
        setBrief(current => current.positioning ? current : { ...current, positioning: seed })
      }, [center.ready, snapshot, data.watchName])

      useEffect(() => {
        const targets = Array.isArray(snapshot?.source?.targets) ? snapshot.source.targets.filter(Boolean) : []
        if (briefTouched.current || targetsSeeded.current || !targets.length) return
        targetsSeeded.current = true
        setBrief(current => current.targets ? current : { ...current, targets: targets.join('，') })
      }, [snapshot])

      const editBrief = next => { briefTouched.current = true; setBrief(next) }

      const topics = Array.isArray(snapshot?.topics) ? snapshot.topics : []
      const filtered = topics.filter(topic => {
        if (filter === 'up') return topic?.trend === 'up'
        if (filter === 'video') return topic?.fit === 'good'
        if (filter === 'goods') return (Array.isArray(topic?.tags) ? topic.tags : []).some(tag => /商品|带货|借势|product|shop/i.test(String(tag)))
        if (filter === 'untried') return !topic?.tried
        return true
      })
      const maxHeat = topics.reduce((max, topic) => Math.max(max, Number(topic?.heat) || 0), 0)
      const activeBase = filtered.find(topic => topic?.id === selectedId) || filtered[0] || null
      const activeIndex = activeBase ? filtered.indexOf(activeBase) : -1
      const active = activeBase ? { ...activeBase, ...(details[activeBase.id] || {}) } : null
      const detailId = activeBase?.id || null
      const detailWhy = Boolean(activeBase?.why)
      const detailRef = useRef(null)

      useEffect(() => {
        if (!detailId || detailWhy || details[detailId] || detailRef.current === detailId) return undefined
        detailRef.current = detailId
        let live = true
        request(`/topic-center/detail?id=${encodeURIComponent(detailId)}`)
          .then(reply => {
            if (!live || !reply?.topic) return
            setDetails(current => ({ ...current, [detailId]: reply.topic }))
          })
          .catch(() => { if (live) detailRef.current = null })
        return () => { live = false }
      }, [detailId, detailWhy, details])

      const scan = () => {
        const targets = brief.targets.split(/[,，]/).map(value => value.trim()).filter(Boolean).slice(0, 3)
        void center.refresh({ query: brief.positioning.trim(), targets })
      }
      const copy = async text => { notify?.((await copyText(text)) ? t('tcCopied') : t('tcCopyFailed')) }
      const anglesOf = topic => (Array.isArray(topic?.angles) ? topic.angles : []).map(String).filter(Boolean)
      const questionsOf = topic => (Array.isArray(topic?.questions) ? topic.questions : []).map(String).filter(Boolean)
      const linksOf = topic => (Array.isArray(topic?.representative) ? topic.representative : []).map(item => item?.url).filter(Boolean)
      const copyShort = topic => {
        const angle = anglesOf(topic)[0]
        const link = linksOf(topic)[0]
        return copy([
          topic?.title || '',
          topic?.why || '',
          angle ? `${t('tcAngles')}：${angle}` : '',
          link
        ].filter(Boolean).join('\n'))
      }
      const copyLong = topic => copy([
        topic?.title || '',
        topic?.why || '',
        anglesOf(topic).length ? `${t('tcAngles')}\n${anglesOf(topic).map((text, index) => `${index + 1}. ${text}`).join('\n')}` : '',
        questionsOf(topic).length ? `${t('tcQuestions')}\n${questionsOf(topic).map(text => `- ${text}`).join('\n')}` : '',
        linksOf(topic).length ? linksOf(topic).join('\n') : ''
      ].filter(Boolean).join('\n\n'))
      const copyBusiness = topic => copy([
        topic?.title || '',
        topic?.why ? `${t('tcWhyLabel')}${topic.why}` : '',
        anglesOf(topic).length ? `${t('tcAngles')}\n${anglesOf(topic).map((text, index) => `${index + 1}. ${text}`).join('\n')}` : '',
        linksOf(topic).join('\n')
      ].filter(Boolean).join('\n\n'))
      const copyWechat = () => copy(topics.slice(0, 10)
        .map((topic, index) => `${index + 1}. ${topic?.title || t('tcUntitled')}${topic?.why ? ` — ${topic.why}` : ''}`)
        .join('\n'))
      const stamp = tcDate(snapshot?.at)
      const snapshotTime = stamp ? `${stamp.day} ${stamp.time}` : ''
      const intervals = [...new Set([...TC_INTERVAL_OPTIONS, Number(center.interval) || 0])].sort((left, right) => left === 0 ? 1 : right === 0 ? -1 : left - right)
      const intervalLabel = minutes => {
        if (!minutes) return t('tcOff')
        const key = `tcEvery${minutes}`
        const text = t(key)
        return text === key ? t('tcEveryN', { n: minutes }) : text
      }
      const nextIn = (() => {
        if (!center.interval) return null
        const at = tcMs(snapshot?.at)
        if (at === null) return center.interval
        return Math.max(1, Math.round(center.interval - (Date.now() - at) / 60000))
      })()
      const selectedLabel = active ? t('tcSelectedLabel', { rank: activeIndex + 1, title: active.title || t('tcUntitled') }) : ''

      const canScan = Boolean(brief.positioning.trim())
      const calls = Number.isFinite(snapshot?.estimate?.callsPerScan) ? snapshot.estimate.callsPerScan : 6
      const detailPane = h('div', { className: 'vw-tc-body' },
        h('div', { className: 'vw-tc-list' },
          !topics.length ? h('p', { className: 'vw-tc-note' }, t('tcTopEmpty'))
            : !filtered.length ? h('p', { className: 'vw-tc-note' }, t('tcFilterEmpty')) : null,
          filtered.length && onMakeTopic ? h('div', { className: 'vw-tc-list-head' },
            h('span', null, t('tcListHead')),
            h('span', null, t('tcListHeadHeat')),
            h('span', null, t('tcListHeadDo'))) : null,
          filtered.map((topic, index) => h('div', { key: topic?.id || index, className: 'vw-tc-item', 'data-topic': topic?.id || undefined },
            h(TopicRow, {
              t, topic, rank: index, max: maxHeat,
              selected: Boolean(activeBase && topic?.id === activeBase.id),
              onSelect: () => setSelectedId(topic?.id || null)
            }),
            onMakeTopic ? h('button', {
              type: 'button', className: 'vw-tc-make', 'data-action': 'make', onClick: () => onMakeTopic({ ...topic, ...(details[topic?.id] || {}) }),
              'aria-label': `${t('proj.fromTopic')} · ${topic?.title || t('tcUntitled')}`, title: t('proj.fromTopic')
            }, h('span', { className: 'vw-tc-make-in' },
              h(Icon, { name: 'plus', size: 12 }),
              h('em', null, t('tcTake')))) : null))),
        h(TopicDetail, {
          t, topic: active, rank: Math.max(0, activeIndex), quota: snapshot?.quota, calls,
          onNotify: notify,
          onMake: onMakeTopic && active ? () => onMakeTopic(active) : null,
          onPlan: onBreakdownPlan || null,
          onCopy: kind => {
            if (!active) return
            if (kind === 'short') void copyShort(active)
            else if (kind === 'long') void copyLong(active)
            else void copyBusiness(active)
          },
          onCopyWechat: () => { void copyWechat() }
        }))

      const pickedSources = tcSourceList(snapshot?.sources ?? center.sources)
      const keepOne = pickedSources.length <= 1

      const centerPane = h('div', { className: 'vw-tc-center', 'data-state': center.ready ? (snapshot ? 'ready' : 'empty') : 'loading' },
        h(TopicScope, { t, brief, onBrief: editBrief, canScan, scanning: center.scanning, onScan: scan, calls }),
        !center.ready ? h(React.Fragment, null,
          h('div', { className: 'vw-tc-skel', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(index => h('i', { key: index }))),
          h('div', { className: 'vw-tc-list', 'aria-hidden': 'true' }, [0, 1, 2].map(index => h('div', { key: index, className: 'vw-topic-skel' }, h('i', null), h('i', null), h('i', null)))))
          : !snapshot
            ? h('div', { className: 'vw-empty vw-tc-empty' },
              h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'radar', size: 22 })),
              h('h2', null, t('topicsEmpty')),
              h('p', null, t('tcEmptyLead', { hint: t('tcDirectionExamples') })),
              h('div', { className: 'vw-empty-actions' },
                h('button', { type: 'button', className: 'vw-primary', disabled: !canScan || center.scanning, onClick: scan },
                  h(Icon, { name: center.scanning ? 'refresh' : 'radar', size: 14 }),
                  t(center.scanning ? 'tcScanning' : 'tcScanOnce')),
                h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard'))))
            : h(React.Fragment, null,
              h('div', { className: 'vw-tc-board-head' },
                h(TopicFilters, { t, value: filter, onChange: setFilter }),
                h('div', { className: 'vw-tc-board-meta' },
                  h(TopicLaneSummary, {
                    t, stats: snapshot.platformStats, sources: pickedSources,
                    open: laneOpen, onOpen: () => setLaneOpen(open => !open)
                  }),
                  h('span', { className: 'vw-tc-current', title: selectedLabel || undefined }, selectedLabel || t('tcPickHint')))),
              laneOpen ? h(TopicLaneSettings, {
                t, stats: snapshot.platformStats, sources: pickedSources,
                keepOne, onSettings, onToggle: center.patchSources
              }) : null,
              detailPane))

      return h('div', { className: 'vw-topics' },
        h('header', { className: 'vw-topics-head vw-tc-head' },
          h('div', { className: 'vw-head-main' },
            h('h1', null, t('tcTitle')),
            h('p', { className: 'vw-sub vw-tc-sub' }, t('tcHeroText'))),
          h('div', { className: 'vw-tc-head-actions' },
            h('button', { type: 'button', className: 'vw-ghost vw-outline', disabled: center.loading || center.scanning, onClick: () => { void center.load() } },
              h(Icon, { name: 'refresh', size: 14 }), t('tcRefresh')),
            h('label', { className: 'vw-tc-interval' },
              h('span', null, t('tcInterval')),
              h('select', {
                value: String(center.interval), disabled: center.patching, 'aria-label': t('tcInterval'),
                onChange: event => { void center.patchInterval(Number(event.target.value)) }
              }, intervals.map(minutes => h('option', { key: minutes, value: String(minutes) }, intervalLabel(minutes))))),
            h('span', { className: 'vw-tc-pill', 'data-state': snapshot?.scanning ? 'scanning' : undefined },
              snapshot
                ? snapshot.scanning ? t('tcBgScanning') : t('tcPillLive')
                : t('tcPillEmpty')),
            h('span', { className: 'vw-tc-stamp', title: snapshot && snapshotTime ? t('tcSnapshotAt', { time: snapshotTime }) : undefined },
              h('span', null, snapshot && snapshotTime ? snapshotTime : t('tcNoSnapshot')),
              center.interval ? h('em', null, t('tcNextScan', { n: nextIn })) : null))),
        center.error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, center.error, t('tcLoadFailed'))) : null,
        centerPane,
        h('section', { className: 'vw-tc-legacy' },
          h('button', {
            type: 'button', className: 'vw-tc-legacy-head', 'aria-expanded': legacyOpen ? 'true' : 'false',
            onClick: () => setLegacyOpen(open => !open)
          },
            h(Icon, { name: 'chevron', size: 14 }),
            h('b', null, t('tcLegacyTitle')),
            h('small', null, t('tcLegacyHint')),
            items.length ? h('span', { className: 'vw-tc-legacy-count' }, String(items.length)) : null),
          legacyOpen ? h('div', { className: 'vw-tc-legacy-body' },
            h('p', { className: 'vw-note vw-tc-legacy-note' }, t(latestSet?.at ? 'topicsSub' : 'topicsNoTime', {
              videos: latestSet?.digest?.videos ?? demand.sample?.videos ?? 0,
              comments: demand.sample?.comments ?? 0,
              time: latestSet?.at ? clock(latestSet.at) : ''
            })),
            h('div', { className: 'vw-topics-tools' },
              h('label', { className: 'vw-searchbox vw-topic-focus' }, h(Icon, { name: 'search', size: 15 }),
                h('input', { className: 'vw-search', type: 'text', maxLength: 200, placeholder: t('focusPlaceholder'), 'aria-label': t('focusPlaceholder'), value: focus, onChange: event => setFocus(event.target.value) })),
              h('button', { type: 'button', className: 'vw-primary', disabled: busy, onClick: draftLegacy }, h(Icon, { name: 'spark', size: 13 }), h('span', null, busy ? t('drafting') : t('draftTopics'))),
              h('button', { type: 'button', className: 'vw-ghost vw-outline', disabled: !latestSet || !items.length, onClick: exportAll }, h(Icon, { name: 'download', size: 13 }), t('exportTopics')),
              h('button', { type: 'button', className: 'vw-icon vw-square', disabled: busy, title: t('refresh'), 'aria-label': t('refresh'), onClick: reloadLegacy }, h(Icon, { name: 'refresh', size: 15 }))),
            error ? h('p', { className: 'vw-error', role: 'alert' }, error === 'MODEL_REQUIRED' ? t('draftNoModel') : t('draftFailed')) : null,
            h(CrossPanel, { t, seed: focus.trim() || data.watchName || '', onConfig: onSettings }),
            h('div', { className: 'vw-topics-body' },
              h('div', { className: 'vw-topic-list' },
                !latestSet && !busy ? h('div', { className: 'vw-empty' },
                  h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'spark', size: 22 })),
                  h('h2', null, t('topicsEmpty')), h('p', null, t('topicsEmptyText')),
                  h('button', { type: 'button', className: 'vw-primary', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard')))
                  : busy && !latestSet ? [0, 1, 2, 3].map(index => h('div', { key: index, className: 'vw-topic-skel', 'aria-hidden': 'true' }, h('i', null), h('i', null), h('i', null)))
                    : latestSet ? [
                      latestSet.notes ? h('p', { key: 'notes', className: 'vw-topic-note' }, latestSet.notes) : null,
                      ...items.map((item, index) => h('article', { key: index, className: 'vw-topic' },
                        h('span', { className: 'vw-topic-no' }, String(index + 1).padStart(2, '0')),
                        h('div', { className: 'vw-topic-body' },
                          h('div', { className: 'vw-topic-title' },
                            h('h3', null, item.title),
                            h('span', { className: 'vw-topic-format' }, item.format)),
                          h('p', { className: 'vw-topic-why' }, item.why),
                          item.evidence?.length ? h('div', { className: 'vw-topic-evidence', role: 'group', 'aria-label': t('topicEvidence') },
                            item.evidence.map((ev, at) => {
                              const known = ev.bvid && board.some(video => video.bvid === ev.bvid)
                              const label = `${ev.label} ${ev.value}`
                              return known
                                ? h('button', { key: at, type: 'button', className: 'vw-topic-ev vw-topic-ev-open', title: ev.bvid, onClick: () => onOpenVideo(ev.bvid) }, label)
                                : h('span', { key: at, className: 'vw-topic-ev', title: ev.bvid || '' }, label)
                            })) : null)))
                      ]
                      : null),
              h(DemandPanel, { t, groups: demand.groups, sample: demand.sample, loading: demandLoading })))
          : null))
    }

    function LibraryView({ t, lib, error, dir, project, records, onOpen, onAction, onClear, onStudio, onBoard, onPackage, onLibrary, notify, fail }) {
      const [query, setQuery] = useState('')
      const [kind, setKind] = useState('all')
      const [scope, setScope] = useState('project')
      const [selectMode, setSelectMode] = useState(false)
      const [picked, setPicked] = useState(() => new Set())
      const [deleteFiles, setDeleteFiles] = useState(false)
      const [deleting, setDeleting] = useState(false)
      const projectId = project?.id || null
      useEffect(() => { setScope('project') }, [projectId])
      const scoped = Boolean(project) && scope === 'project'
      const items = lib.items
      const stats = lib.stats
      const needle = query.trim().toLocaleLowerCase()
      const visible = items.filter(item => (!scoped || projectHas(project, item))
        && (kind === 'all' || (kind === 'sources' ? item.kind === 'source' : item.kind === 'render'))
        && (!needle || [item.title, item.author, item.bvid, fileName(item.file)].join('\n').toLocaleLowerCase().includes(needle)))
      const active = visible.filter(item => item.status !== 'done')
      const done = visible.filter(item => item.status === 'done')
      const pickedItems = items.filter(item => picked.has(assetKey(item)))
      const allVisiblePicked = visible.length > 0 && visible.every(item => picked.has(assetKey(item)))
      const recent = items.filter(item => item.status === 'done' && item.exists !== false).slice(0, 3)
      const latestSource = items.find(item => item.kind === 'source' && item.status === 'done' && item.exists !== false)
      const clearable = items.some(item => item.kind === 'source' && item.status !== 'queued' && item.status !== 'running')
      const recordOf = item => item.kind === 'render' ? (records || []).find(entry => entry.id === item.id) || null : null
      useEffect(() => {
        setPicked(current => {
          const alive = new Set(items.map(assetKey))
          if (![...current].some(key => !alive.has(key))) return current
          return new Set([...current].filter(key => alive.has(key)))
        })
      }, [items])
      useEffect(() => { setPicked(new Set()) }, [scope, projectId])
      useEffect(() => {
        if (!selectMode) return
        const onKey = event => {
          if (event.key !== 'Escape') return
          setSelectMode(false)
          setPicked(new Set())
          setDeleteFiles(false)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [selectMode])
      const togglePicked = item => setPicked(current => {
        const next = new Set(current)
        const key = assetKey(item)
        if (next.has(key)) next.delete(key); else next.add(key)
        return next
      })
      const toggleSelectMode = () => {
        setSelectMode(value => !value)
        setPicked(new Set())
        setDeleteFiles(false)
      }
      const toggleVisiblePicked = () => setPicked(current => {
        const next = new Set(current)
        if (visible.every(item => next.has(assetKey(item)))) visible.forEach(item => next.delete(assetKey(item)))
        else visible.forEach(item => next.add(assetKey(item)))
        return next
      })
      const removePicked = async () => {
        if (!pickedItems.length || deleting) return
        const count = pickedItems.length
        const cascade = pickedItems.some(item => item.kind === 'source')
        const question = `${t(deleteFiles ? 'confirmDeleteAssetsFiles' : 'confirmDeleteAssets', { count })}${cascade ? `\n${t('confirmDeleteAssetsCascade')}` : ''}`
        if (!window.confirm(question)) return
        setDeleting(true)
        try {
          const reply = await request('/library/delete', {
            method: 'POST',
            body: { items: pickedItems.map(item => ({ kind: item.kind, id: item.id })), files: deleteFiles }
          })
          setPicked(new Set())
          setSelectMode(false)
          setDeleteFiles(false)
          if (reply?.library) onLibrary?.(reply.library)
          const removed = Number(reply?.removed ?? count) + Number(reply?.cascade || 0)
          const skipped = Array.isArray(reply?.skipped) ? reply.skipped : []
          const active = skipped.filter(item => item?.reason === 'ACTIVE').length
          const outside = skipped.filter(item => item?.reason === 'OUTSIDE_ROOT').length
          const message = t(active ? 'libDeletedSkipped' : 'libDeleted', { count: removed, skipped: active })
          notify?.(outside ? `${message} · ${t('libDeletedKept', { count: outside })}` : message)
        } catch (error) {
          fail(error)
        } finally {
          setDeleting(false)
        }
      }
      const actionsOf = item => {
        if (item.status !== 'done' || item.exists === false) return null
        if (item.kind === 'source') return [{ key: 'studio', icon: 'scissors', label: t('toStudio'), onClick: () => onStudio(item.id) }]
        return onPackage && project && projectHas(project, item)
          ? [{ key: 'package', icon: 'doc', label: t('pack.open'), onClick: () => onPackage(project.id) }] : null
      }
      const group = (label, list) => list.length ? h('section', { className: 'vw-lib-group', 'data-group': label },
        h('h2', { className: 'vw-lib-group-label' }, h('span', null, t(label === 'active' ? 'groupActive' : 'groupDone')), h('em', null, String(list.length))),
        h('div', { className: 'vw-asset-grid' }, list.map(item => h(AssetCard, {
          key: `${item.kind}-${item.id}`, t, item, onOpen, onAction,
          selectMode, picked: picked.has(assetKey(item)), onToggle: togglePicked,
          aspect: item.kind === 'render' ? aspectOf(item, recordOf(item)) : null, actions: actionsOf(item)
        })))) : null
      return h('div', { className: 'vw-library' },
        h('div', { className: 'vw-lib-main' },
          h('header', { className: 'vw-lib-head' },
            h('div', { className: 'vw-head-main' },
              h('h1', null, t('tab.library')),
              h('p', { className: 'vw-sub' }, t(stats.renders === 1 ? 'libSubOneRender' : 'libSub', { sources: stats.sources, renders: stats.renders })))),
          project ? h('div', { className: 'vw-chips vw-lib-scope', role: 'group', 'aria-label': t('proj.scope') },
            ['all', 'project'].map(id => h('button', {
              key: id, type: 'button', className: 'vw-chip', 'data-scope': id, 'aria-pressed': scope === id ? 'true' : 'false',
              'data-state': scope === id ? 'include' : 'none', onClick: () => setScope(id)
            }, id === 'all' ? t('proj.scopeAll') : t('proj.scopeProject'), id === 'project' ? h('span', null, String(items.filter(item => projectHas(project, item)).length)) : null))) : null,
          h('div', { className: 'vw-lib-tools' },
            h('label', { className: 'vw-searchbox' }, h(Icon, { name: 'search', size: 15 }),
              h('input', { className: 'vw-search', type: 'search', placeholder: t('libSearch'), 'aria-label': t('libSearch'), value: query, onChange: event => setQuery(event.target.value) })),
            h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('libKind') },
              ['all', 'sources', 'renders'].map(id => h('button', { key: id, type: 'button', 'aria-pressed': kind === id ? 'true' : 'false', onClick: () => setKind(id) },
                t(id === 'all' ? 'libAll' : id === 'sources' ? 'libSources' : 'libRenders')))),
            h('span', { className: 'vw-grow' }),
            items.length ? h('button', {
              type: 'button', className: 'vw-ghost vw-outline', 'data-action': 'select', 'aria-pressed': selectMode ? 'true' : 'false',
              onClick: toggleSelectMode
            }, h(Icon, { name: selectMode ? 'close' : 'check', size: 13 }), selectMode ? t('libSelectDone') : t('libSelect')) : null,
            clearable && !selectMode ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onClear }, h(Icon, { name: 'trash', size: 13 }), t('clearRecords')) : null,
            selectMode ? h('div', { className: 'vw-lib-bulk', role: 'group', 'aria-label': t('libSelect') },
              h('b', { className: 'vw-bulk-count', 'aria-live': 'polite' }, t('libSelected', { count: pickedItems.length })),
              h('button', { type: 'button', className: 'vw-ghost', disabled: !visible.length, onClick: toggleVisiblePicked }, allVisiblePicked ? t('libSelectNone') : t('libSelectAll')),
              h('button', {
                type: 'button', className: 'vw-ghost vw-outline vw-bulk-del', 'data-action': 'delete',
                disabled: !pickedItems.length || deleting, onClick: () => { void removePicked() }
              }, h(Icon, { name: 'trash', size: 13 }), t('libDelete')),
              h('label', { className: 'vw-bulk-files' },
                h('input', { type: 'checkbox', checked: deleteFiles, onChange: event => setDeleteFiles(event.target.checked) }),
                t('libDeleteFiles')),
              h('small', { className: 'vw-bulk-hint' }, t('libDeleteFilesHint'))) : null),
          error ? h('p', { className: 'vw-note vw-warn-line', role: 'status' }, t('libraryFailed')) : null,
          !items.length ? h('div', { className: 'vw-empty' },
            h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'film', size: 22 })),
            h('h2', null, t('libEmpty')), h('p', null, t('libEmptyText')),
            h('button', { className: 'vw-primary', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard')))
            : visible.length ? h('div', { className: 'vw-lib-groups' }, group('active', active), group('done', done))
              : scoped && !items.some(item => projectHas(project, item)) ? h('div', { className: 'vw-empty-text' },
                h('p', null, t('proj.libEmpty')),
                h('div', { className: 'vw-empty-actions' },
                  h('button', { type: 'button', className: 'vw-primary', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard')),
                  h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => setScope('all') }, t('proj.scopeAll'))))
                : h('p', { className: 'vw-empty-text' }, t('libNoMatch'))),
        h('aside', { className: 'vw-lib-rail' },
          h('div', { className: 'vw-rail-block' },
            h('span', { className: 'vw-rail-h' }, t('localAssets')),
            h('dl', { className: 'vw-rail-kv' },
              h('div', null, h('dt', null, t('libSources')), h('dd', null, String(stats.sources))),
              h('div', null, h('dt', null, t('libRenders')), h('dd', null, String(stats.renders))),
              h('div', null, h('dt', null, t('usage')), h('dd', null, bytesText(stats.bytes) || '—'))),
            dir ? h('p', { className: 'vw-rail-path', title: dir }, dir) : null,
            latestSource ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction(latestSource, 'reveal') }, h(Icon, { name: 'folder', size: 13 }), revealLabel(t)) : null),
          recent.length ? h('div', { className: 'vw-rail-block' },
            h('span', { className: 'vw-rail-h' }, t('recent')),
            recent.map(item => h('button', { key: `${item.kind}-${item.id}`, type: 'button', className: 'vw-rail-item', onClick: () => onOpen(item) },
              h(Thumb, { item }),
              h('span', { className: 'vw-rail-x' },
                h('b', null, item.title || item.id),
                h('span', null, [t(item.kind === 'render' ? 'libRenders' : 'libSources'), item.finishedAt ? clock(item.finishedAt) : null].filter(Boolean).join(' · ')))))) : null,
          h('div', { className: 'vw-rail-block' },
            h('span', { className: 'vw-rail-h' }, t('tab.studio')),
            h('button', { type: 'button', className: 'vw-ghost vw-outline', disabled: !latestSource, onClick: () => onStudio(latestSource?.id) }, h(Icon, { name: 'scissors', size: 13 }), t('openStudio')))))
    }

    const INSP_PETS = ['猫', '狗', '其他', '未知']
    const INSP_GENRES = ['反差搞笑', '拟人剧情', '意外翻车', '配音整活', '日常萌态', '创意特效', '其他']
    const INSP_PLATFORMS = { x: 'X', bilibili: 'B 站', youtube: 'YouTube', tiktok: 'TikTok', douyin: '抖音', xiaohongshu: '小红书', instagram: 'Instagram', reddit: 'Reddit', facebook: 'Facebook', vimeo: 'Vimeo' }
    const INSP_DOMAINS = ['x.com', 'twitter.com', 'bilibili.com', 'b23.tv', 'youtube.com', 'youtu.be', 'tiktok.com', 'douyin.com', 'xiaohongshu.com', 'xhslink.com', 'instagram.com', 'reddit.com', 'redd.it', 'facebook.com', 'fb.watch', 'vimeo.com']
    const INSP_URL = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|tv|be|co|me|link|it|watch)\/[^\s<>"'`）】》」』，。；！？]+/gi
    const INSP_IMPORT_LIMIT = 50
    const inspPlatform = (t, id) => INSP_PLATFORMS[id] || id || ''
    const inspCoverUrl = item => `${API}/media?kind=inspiration-cover&id=${encodeURIComponent(item.id)}`
    const inspMediaUrl = item => `${API}/media?kind=inspiration&id=${encodeURIComponent(item.id)}`
    const inspSeconds = stamp => {
      const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(String(stamp || ''))
      if (!match) return null
      return Number(match[1] || 0) * 3600 + Number(match[2]) * 60 + Number(match[3])
    }
    const inspRunning = item => ['queued', 'downloading', 'analyzing'].includes(item?.status)
    const inspStatusText = (t, item) => {
      if (item?.status === 'queued') return t('inspQueued')
      if (item?.status === 'downloading') return t('inspDownloading', { pct: Math.round(Number(item.progress) || 0) })
      if (item?.status === 'analyzing') return item.stage === 'asr' ? t('inspStageAsr') : item.stage === 'model' ? t('inspStageModel') : t('inspAnalyzing')
      return ''
    }
    const inspBasisText = (t, analysis) => {
      const labels = (analysis?.basis || []).map(key => key === 'asr' ? t('inspBasisAsr') : key === 'frames' ? t('inspBasisFrames') : key === 'meta' ? t('inspBasisMeta') : '').filter(Boolean)
      return labels.length ? t('inspBasis', { basis: labels.join(' + ') }) : ''
    }
    function inspLinks(text) {
      const found = String(text || '').match(INSP_URL) || []
      const seen = new Set()
      const out = []
      for (const raw of found) {
        const cleaned = raw.replace(/[,.;:!?)\]}]+$/, '')
        let url
        try { url = new URL(/^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`) } catch { continue }
        const host = url.hostname.toLowerCase().replace(/^(www|m|mobile)\./, '')
        if (!INSP_DOMAINS.some(domain => host === domain || host.endsWith(`.${domain}`))) continue
        let key = url.href
        const x = url.pathname.match(/\/status(?:es)?\/(\d+)/)
        if (x && (host === 'x.com' || host === 'twitter.com')) key = `x:${x[1]}`
        if (seen.has(key)) continue
        seen.add(key)
        out.push(cleaned)
      }
      return out
    }
    function inspCopyText(t, item) {
      const analysis = item.analysis
      if (!analysis) return [item.title || item.url, item.url].filter(Boolean).join('\n')
      const points = (analysis.funnyPoints || []).map(point => `- ${point.t ? `[${point.t}] ` : ''}${point.moment}${point.why ? ` — ${point.why}` : ''}${point.craft ? `（${t('inspCraft', { text: point.craft })}）` : ''}`)
      return [
        item.title || item.url,
        analysis.summary,
        [analysis.pet, analysis.genre, ...(analysis.tags || [])].filter(Boolean).join(' · '),
        points.length ? `${t('inspFunnyPoints')}:\n${points.join('\n')}` : '',
        analysis.idea ? `${t('inspIdea')} · ${analysis.idea}` : '',
        item.url
      ].filter(Boolean).join('\n')
    }

    function InspirationCard({ t, item, onOpen, onAction }) {
      const analysis = item.analysis
      const running = inspRunning(item)
      const failed = item.status === 'failed' || item.status === 'cancelled'
      const points = analysis?.funnyPoints || []
      const first = points[0] || null
      const [broken, setBroken] = useState(false)
      useEffect(() => { setBroken(false) }, [item.cover])
      return h('article', { className: 'vw-insp-card', 'data-id': item.id, 'data-status': item.status },
        h('button', { type: 'button', className: 'vw-insp-open', onClick: onOpen, 'aria-label': `${t('inspDetail')} · ${item.title || item.url}` },
          h('div', { className: 'vw-insp-cover' },
            h(Icon, { name: 'paw', size: 30 }),
            item.hasCover && !broken ? h('img', { src: inspCoverUrl(item), alt: '', loading: 'lazy', onError: () => setBroken(true) }) : null,
            inspPlatform(t, item.platform) ? h('span', { className: 'vw-insp-badge' }, inspPlatform(t, item.platform)) : null,
            Number.isFinite(item.duration) && item.duration > 0 ? h('span', { className: 'vw-insp-dur' }, duration(Math.round(item.duration))) : null,
            running ? h('span', { className: 'vw-insp-state', role: 'status' }, inspStatusText(t, item)) : null,
            running ? h('span', { className: 'vw-insp-prog', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.max(4, Math.min(100, Number(item.progress) || 0))}%` } })) : null),
          h('div', { className: 'vw-insp-body' },
            h('b', { className: 'vw-insp-title' }, item.title || item.url),
            h('span', { className: 'vw-insp-meta' }, [item.author, inspPlatform(t, item.platform)].filter(Boolean).join(' · ') || item.url),
            analysis ? h('div', { className: 'vw-insp-chips' },
              h('span', { className: 'vw-insp-chip', 'data-kind': 'pet' }, analysis.pet),
              analysis.genre ? h('span', { className: 'vw-insp-chip' }, analysis.genre) : null,
              ...(analysis.tags || []).slice(0, 3).map(tag => h('span', { key: tag, className: 'vw-insp-chip' }, tag))) : null,
            analysis?.summary ? h('p', { className: 'vw-insp-summary' }, analysis.summary) : null,
            failed ? h('span', { className: 'vw-insp-err' }, item.status === 'cancelled' ? t('inspCancelled') : failureText(t, item.error, t('inspFailed'))) : null,
            first ? h('span', { className: 'vw-insp-fun' }, h('b', null, t('inspFunnyCount', { n: points.length })), h('span', null, `${first.t ? `${first.t} ` : ''}${first.moment}`)) : null)),
        failed || running ? h('div', { className: 'vw-insp-foot' },
          failed
            ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction('retry') }, h(Icon, { name: 'refresh', size: 12 }), t('inspRetry'))
            : h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction('cancel') }, t('inspCancel'))) : null)
    }

    function InspirationDetail({ t, item, onAction, notify }) {
      const videoRef = useRef(null)
      const [broken, setBroken] = useState(false)
      const analysis = item.analysis
      const running = inspRunning(item)
      const canPlay = Boolean(item.hasFile) && item.status !== 'downloading' && item.status !== 'queued'
      const points = analysis?.funnyPoints || []
      const basis = inspBasisText(t, analysis)
      useEffect(() => { setBroken(false) }, [item.cover])
      const copy = async () => {
        const ok = await copyText(inspCopyText(t, item))
        notify?.(ok ? t('inspCopied') : item.url)
      }
      const seek = stamp => {
        const seconds = inspSeconds(stamp)
        if (seconds === null || !videoRef.current) return
        videoRef.current.currentTime = seconds
        try { videoRef.current.play?.()?.catch?.(() => {}) } catch {}
      }
      return h('div', { className: 'vw-insp-detail' },
        canPlay
          ? h('video', { ref: videoRef, className: 'vw-insp-video', controls: true, preload: 'metadata', playsInline: true, poster: item.hasCover && !broken ? inspCoverUrl(item) : undefined, src: inspMediaUrl(item), onError: () => setBroken(true) })
          : h('div', { className: 'vw-insp-video vw-insp-video-empty' }, h('span', null, running ? inspStatusText(t, item) : t('inspNoVideo'))),
        h('div', { className: 'vw-insp-detail-meta' },
          h('a', { href: item.url, target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'external', size: 12 }), inspPlatform(t, item.platform) ? `${inspPlatform(t, item.platform)} · ${t('inspSource')}` : t('inspSource')),
          item.author ? h('span', null, item.author) : null,
          Number.isFinite(item.duration) && item.duration > 0 ? h('span', null, duration(Math.round(item.duration))) : null,
          item.metrics?.play ? h('span', null, t('play', { count: compact(item.metrics.play) })) : null,
          item.metrics?.like ? h('span', null, `${t('stat.like')} ${compact(item.metrics.like)}`) : null),
        analysis ? h(React.Fragment, null,
          h('div', { className: 'vw-insp-chips' },
            h('span', { className: 'vw-insp-chip', 'data-kind': 'pet' }, analysis.pet),
            analysis.genre ? h('span', { className: 'vw-insp-chip' }, analysis.genre) : null,
            (analysis.tags || []).map(tag => h('span', { key: tag, className: 'vw-insp-chip' }, tag))),
          analysis.summary ? h('section', { className: 'vw-insp-sec' }, h('h3', null, t('inspContent')), h('p', null, analysis.summary)) : null,
          points.length ? h('section', { className: 'vw-insp-sec' },
            h('h3', null, t('inspFunnyPoints')),
            h('ol', { className: 'vw-insp-points' }, points.map((point, index) => {
              const seekable = Boolean(point.t && inspSeconds(point.t) !== null && canPlay)
              return h('li', { key: index, className: 'vw-insp-point' },
                seekable
                  ? h('button', { type: 'button', className: 'vw-insp-time', title: t('inspSeek', { time: point.t }), 'aria-label': t('inspSeek', { time: point.t }), onClick: () => seek(point.t) }, point.t)
                  : h('span', { className: 'vw-insp-time vw-insp-time-off' }, point.t || '—'),
                h('div', { className: 'vw-insp-point-body' },
                  h('b', null, point.moment),
                  point.why ? h('p', null, point.why) : null,
                  point.craft ? h('p', { className: 'vw-insp-craft' }, t('inspCraft', { text: point.craft })) : null))
            }))) : null,
          analysis.hook || analysis.idea ? h('section', { className: 'vw-insp-sec' },
            analysis.hook ? h('p', null, h('b', null, `${t('inspHook')} · `), analysis.hook) : null,
            analysis.idea ? h('p', { className: 'vw-insp-idea' }, h('b', null, `${t('inspIdea')} · `), analysis.idea) : null) : null,
          basis ? h('p', { className: 'vw-note' }, basis) : null) : null,
        item.error ? h('p', { className: 'vw-note vw-warn-line', role: 'alert' }, failureText(t, item.error, t('inspFailed'))) : null,
        h('div', { className: 'vw-insp-detail-actions' },
          h('a', { className: 'vw-ghost vw-outline', href: item.url, target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'external', size: 13 }), t('inspSourceOpen')),
          analysis ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => { void copy() } }, h(Icon, { name: 'copy', size: 13 }), t('inspCopy')) : null,
          item.hasFile ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction('reveal') }, h(Icon, { name: 'folder', size: 13 }), t('inspReveal')) : null,
          h('span', { className: 'vw-grow' }),
          running ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction('cancel') }, t('inspCancel')) : null,
          !running ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction('retry') }, h(Icon, { name: 'refresh', size: 13 }), item.status === 'done' ? t('inspReanalyze') : t('inspRetry')) : null,
          h('button', {
            type: 'button', className: 'vw-danger', onClick: () => { if (window.confirm(t('inspConfirmDelete'))) onAction('delete') }
          }, h(Icon, { name: 'trash', size: 13 }), t('inspDelete'))))
    }

    function InspirationImportDialog({ t, onClose, onSubmit, notify, fail }) {
      const [text, setText] = useState('')
      const [fileName, setFileName] = useState('')
      const [busy, setBusy] = useState(false)
      const [reading, setReading] = useState(false)
      const count = useMemo(() => inspLinks(text).length, [text])
      const pick = async event => {
        const chosen = event.target.files?.[0]
        if (!chosen) return
        setReading(true)
        try {
          const raw = await chosen.text()
          const links = inspLinks(raw)
          setText(links.length ? links.join('\n') : raw)
          setFileName(chosen.name)
          if (!links.length) notify?.(t('error.INSPIRATION_NO_LINKS'))
        } catch { fail?.({ code: 'INSPIRATION_FAILED' }, t('inspImportFailed')) } finally {
          setReading(false)
          event.target.value = ''
        }
      }
      const submit = async event => {
        event.preventDefault()
        if (!text.trim() || busy || reading || count > INSP_IMPORT_LIMIT) return
        setBusy(true)
        try {
          const reply = await onSubmit(text)
          if (reply) onClose()
        } finally { setBusy(false) }
      }
      const hint = reading ? t('inspAdding')
        : count > INSP_IMPORT_LIMIT ? t('error.INSPIRATION_TOO_MANY')
          : fileName ? `${fileName} · ${t('inspImportCount', { count })}`
            : count ? t('inspImportCount', { count }) : t('inspImportHint')
      return h(Dialog, { title: t('inspImportTitle'), closeLabel: t('close'), onClose, wide: true, className: 'vw-insp-import-dialog' },
        h('form', { className: 'vw-form vw-insp-import', onSubmit: submit },
          h('textarea', { rows: 7, value: text, placeholder: t('inspImportPlaceholder'), 'aria-label': t('inspImportPlaceholder'), onChange: event => { setText(event.target.value); setFileName('') } }),
          h('div', { className: 'vw-insp-file-row' },
            h('label', { className: 'vw-ghost vw-outline vw-insp-file' },
              h(Icon, { name: 'folder', size: 13 }), t('inspImportFile'),
              h('input', { type: 'file', accept: '.json,.csv,.txt,.html,.htm,.md', onChange: pick })),
            h('span', { className: count > INSP_IMPORT_LIMIT ? 'vw-note vw-warn' : 'vw-note' }, hint),
            h('a', { className: 'vw-insp-xlink', href: 'https://x.com/i/bookmarks', target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'external', size: 12 }), t('inspOpenX'))),
          h('footer', null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
            h('button', { type: 'submit', className: 'vw-primary', disabled: busy || reading || !text.trim() || count > INSP_IMPORT_LIMIT }, busy ? t('inspImporting') : t('inspImportSubmit')))))
    }

    const XCandidateCard = React.memo(function XCandidateCard({ t, item, status = 'pending', picked, onToggle, onRestore, busy }) {
      const [broken, setBroken] = useState(false)
      useEffect(() => { setBroken(false) }, [item.thumbnail])
      const title = item.text || t('xNoText')
      const pending = status === 'pending'
      const imported = status === 'imported'
      const ignored = status === 'ignored'
      const meta = [
        item.metrics?.play !== null && item.metrics?.play !== undefined ? t('play', { count: compact(item.metrics.play) }) : null,
        item.metrics?.like !== null && item.metrics?.like !== undefined ? `${t('stat.like')} ${compact(item.metrics.like)}` : null,
        item.source === 'likes' ? t('xLikes') : t('xBookmarks'),
        item.sensitive ? t('xSensitive') : null
      ].filter(Boolean).join(' · ')
      const body = h('span', { className: 'vw-xcand-body' },
        h('b', { className: 'vw-xcand-text' }, title),
        h('span', { className: 'vw-xcand-author' }, [item.authorHandle ? `@${item.authorHandle}` : null, item.author].filter(Boolean).join(' · ') || 'X'),
        h('span', { className: 'vw-xcand-meta' }, meta),
        (item.themeTerms?.length || item.tags?.length) ? h('span', { className: 'vw-xcand-tags' }, [
          ...(item.themeMatched ? (item.themeTerms || []).slice(0, 3).map(term => h('em', { key: `term-${term}` }, term)) : []),
          ...(item.tags || []).slice(0, 4).map(tag => h('span', { key: `tag-${tag}` }, `#${tag}`))
        ]) : null)
      const thumb = h('span', { className: 'vw-xcand-thumb' },
        item.thumbnail && !broken
          ? h('img', { src: item.thumbnail, alt: '', loading: 'lazy', decoding: 'async', referrerPolicy: 'no-referrer', onError: () => setBroken(true) })
          : h(Icon, { name: 'film', size: 22 }),
        Number.isFinite(item.duration) && item.duration > 0 ? h('span', { className: 'vw-xcand-dur' }, duration(Math.round(item.duration))) : null,
        pending && item.themeMatched ? h('span', { className: 'vw-xcand-match' }, t('xMatched')) : null,
        pending && item.isNew ? h('span', { className: 'vw-xcand-new' }, t('xNew')) : null,
        !pending ? h('span', { className: 'vw-xcand-state', 'data-status': status }, imported ? t('xStateImported') : t('xStateIgnored')) : null)
      return h('article', {
        className: 'vw-xcand', 'data-id': item.id, 'data-status': status,
        'data-picked': pending ? (picked ? 'true' : 'false') : undefined
      },
        pending ? h('button', {
          type: 'button', className: 'vw-xcand-pick', role: 'checkbox', 'aria-checked': picked ? 'true' : 'false',
          'aria-label': `${picked ? t('xSelectNone') : t('xSelectAll')} · ${title}`, disabled: busy, onClick: () => onToggle(item.id)
        }, picked ? h(Icon, { name: 'check', size: 12 }) : null) : null,
        pending
          ? h('button', { type: 'button', className: 'vw-xcand-open', onClick: () => onToggle(item.id) }, thumb, body)
          : h('div', { className: 'vw-xcand-open' }, thumb, body),
        h('a', {
          className: 'vw-xcand-link', href: item.url, target: '_blank', rel: 'noreferrer noopener',
          title: t('xOpenPost'), 'aria-label': t('xOpenPost')
        }, h(Icon, { name: 'external', size: 12 })),
        ignored && onRestore ? h('button', { type: 'button', className: 'vw-xcand-restore', disabled: busy, onClick: onRestore }, t('xRestore')) : null)
    })

    const X_SYNC_BATCH = 40
    const X_SELECT_MAX = 50
    const xCandidateStatus = item => item?.status === 'imported' || item?.status === 'ignored' || item?.status === 'pending'
      ? item.status
      : item?.inLibrary ? 'imported' : item?.ignoredAt ? 'ignored' : 'pending'
    const xCandidateCounts = list => {
      const result = { total: 0, matched: 0, pending: 0, pendingMatched: 0, imported: 0, ignored: 0 }
      for (const item of list || []) {
        const status = xCandidateStatus(item)
        result.total++
        if (item?.themeMatched) result.matched++
        result[status]++
        if (status === 'pending' && item?.themeMatched) result.pendingMatched++
      }
      return result
    }
    const xDefaultThemeFilter = (view, source) => {
      if (!String(view?.theme || '').trim()) return 'all'
      const matched = (view?.candidates || []).filter(item => item.source === source && xCandidateStatus(item) === 'pending' && item.themeMatched).length
      return matched > 0 ? 'matched' : 'all'
    }
    const xViewStamp = view => JSON.stringify([
      view?.handle, view?.theme, view?.browser, view?.available,
      view?.running?.source || null, view?.running?.startedAt || null,
      view?.last?.likes?.at || null, view?.last?.likes?.error || null, view?.last?.likes?.added ?? null,
      view?.last?.bookmarks?.at || null, view?.last?.bookmarks?.error || null, view?.last?.bookmarks?.added ?? null,
      xCandidateCounts(view?.candidates || []),
      (view?.candidates || []).map(item => `${item.id}:${xCandidateStatus(item)}:${item.themeMatched ? 1 : 0}:${item.isNew ? 1 : 0}`).join('|')
    ])

    function XSyncDialog({ t, onClose, notify, onImport, onOpenSettings }) {
      const [view, setView] = useState(null)
      const [source, setSource] = useState('likes')
      const [handle, setHandle] = useState('')
      const [theme, setTheme] = useState('萌宠')
      const [limit, setLimit] = useState(100)
      const [statusFilter, setStatusFilter] = useState('pending')
      const [themeFilter, setThemeFilter] = useState('matched')
      const [query, setQuery] = useState('')
      const [selected, setSelected] = useState(() => new Set())
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const [visibleCount, setVisibleCount] = useState(X_SYNC_BATCH)
      const alive = useRef(true)
      const ready = useRef(false)
      const viewKey = useRef('')
      const selectedRef = useRef(selected)
      const candidatesRef = useRef([])
      const sourceRef = useRef(source)
      const themeTouched = useRef(false)
      const listRef = useRef(null)
      selectedRef.current = selected
      sourceRef.current = source

      const applyView = useCallback((next, reflowTheme = false) => {
        if (!alive.current) return
        viewKey.current = xViewStamp(next)
        setView(next)
        if (reflowTheme && !themeTouched.current) setThemeFilter(xDefaultThemeFilter(next, sourceRef.current))
      }, [])
      const clearSelection = useCallback(() => {
        selectedRef.current = new Set()
        setSelected(new Set())
      }, [])
      const load = useCallback(async (silent = false) => {
        if (!silent) setError(null)
        try {
          const next = await request('/x/sync')
          if (!alive.current) return
          const stamp = xViewStamp(next)
          const first = !ready.current
          const changed = first || stamp !== viewKey.current
          if (changed) {
            viewKey.current = stamp
            setView(next)
          }
          if (first) {
            ready.current = true
            const initialSource = (next.last?.bookmarks?.at || 0) > (next.last?.likes?.at || 0) ? 'bookmarks' : 'likes'
            setSource(initialSource)
            setHandle(next.handle || '')
            setTheme(next.theme ?? '萌宠')
            setStatusFilter('pending')
            themeTouched.current = false
            setThemeFilter(xDefaultThemeFilter(next, initialSource))
          } else if (changed && !themeTouched.current) {
            setThemeFilter(xDefaultThemeFilter(next, sourceRef.current))
          }
        } catch (failure) {
          if (alive.current) setError(failure?.code || 'X_SYNC_FAILED')
        }
      }, [])

      useEffect(() => {
        alive.current = true
        void load()
        return () => { alive.current = false }
      }, [load])

      const [install, setInstall] = useState(null)
      const autoInstall = useRef(false)
      const installNotified = useRef(false)
      const startInstall = useCallback(async () => {
        if (!alive.current) return
        setInstall(current => current?.status === 'installing' ? current : { name: 'gallery-dl', status: 'installing', step: 'check' })
        try {
          const reply = await request('/deps/install', { method: 'POST', body: { name: 'gallery-dl' } })
          if (!alive.current) return
          if (reply?.install) setInstall(reply.install)
          else setInstall({ name: 'gallery-dl', status: 'failed', error: 'GALLERYDL_INSTALL_FAILED' })
        } catch (failure) {
          if (alive.current) setInstall({ name: 'gallery-dl', status: 'failed', error: failure?.code || 'GALLERYDL_INSTALL_FAILED' })
        }
      }, [])
      useEffect(() => {
        if (!view || view.available || autoInstall.current) return
        autoInstall.current = true
        void startInstall()
      }, [view, startInstall])
      const installingTool = install?.status === 'installing'
      useEffect(() => {
        if (!installingTool) return undefined
        let cancelled = false
        const poll = async () => {
          try {
            const reply = await request('/deps/install?name=gallery-dl')
            if (!cancelled && alive.current && reply?.install) setInstall(reply.install)
          } catch (failure) {
            if (!cancelled && alive.current) setInstall({ name: 'gallery-dl', status: 'failed', error: failure?.code || 'GALLERYDL_INSTALL_FAILED' })
          }
        }
        const timer = setInterval(poll, 1200)
        return () => { cancelled = true; clearInterval(timer) }
      }, [installingTool])
      useEffect(() => {
        if (view?.available) {
          installNotified.current = false
          return
        }
        if (install?.status !== 'done' || installNotified.current) return
        installNotified.current = true
        notify?.(t('xInstalled'))
        void load(true)
      }, [view?.available, install?.status, load, notify, t])

      const running = Boolean(view?.running)
      const startedAt = Number(view?.running?.startedAt) || 0
      const [elapsed, setElapsed] = useState(0)
      const runBase = useRef(null)
      useEffect(() => {
        if (!running) return undefined
        const timer = setInterval(() => { void load(true) }, 1500)
        return () => clearInterval(timer)
      }, [running, load])
      useEffect(() => {
        if (!running) {
          runBase.current = null
          setElapsed(0)
          return undefined
        }
        if (runBase.current === null) {
          const now = Date.now()
          const age = startedAt > 0 ? now - startedAt : 0
          runBase.current = age >= 0 && age <= 30 * 60_000 ? startedAt : now
        }
        const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - runBase.current) / 1000)))
        tick()
        const timer = setInterval(tick, 1000)
        return () => clearInterval(timer)
      }, [running, startedAt])

      const historyStamp = `${view?.theme || ''}:${view?.last?.likes?.at || ''}:${view?.last?.bookmarks?.at || ''}`
      useEffect(() => {
        setVisibleCount(X_SYNC_BATCH)
        if (listRef.current) listRef.current.scrollTop = 0
      }, [source, statusFilter, themeFilter, query, historyStamp])

      const start = async event => {
        event?.preventDefault?.()
        if (busy || running || !view) return
        setBusy(true)
        setError(null)
        try {
          const body = { source, theme: theme.trim(), limit }
          if (source === 'likes') body.handle = handle.trim()
          const next = await request('/x/sync/start', { method: 'POST', body })
          if (!alive.current) return
          applyView(next, true)
        } catch (failure) { if (alive.current) setError(failure?.code || 'X_SYNC_FAILED') } finally {
          if (alive.current) setBusy(false)
        }
      }

      const cancel = async () => {
        try {
          const next = await request('/x/sync/cancel', { method: 'POST' })
          if (alive.current) applyView(next)
        } catch (failure) { if (alive.current) setError(failure?.code || 'X_SYNC_FAILED') }
      }

      const toggle = useCallback(id => {
        if (busy) return
        const item = candidatesRef.current.find(entry => entry.id === id)
        if (!item || item.status !== 'pending') return
        const current = selectedRef.current
        if (current.has(id)) {
          const next = new Set(current)
          next.delete(id)
          selectedRef.current = next
          setSelected(next)
        } else if (current.size >= X_SELECT_MAX) {
          notify?.(t('xSelectLimit'))
        } else {
          const next = new Set(current).add(id)
          selectedRef.current = next
          setSelected(next)
        }
      }, [busy, notify, t])

      const candidates = useMemo(() => (view?.candidates || []).map(item => ({ ...item, status: xCandidateStatus(item) })), [view])
      candidatesRef.current = candidates
      const countsBySource = useMemo(() => ({
        likes: xCandidateCounts(candidates.filter(item => item.source === 'likes')),
        bookmarks: xCandidateCounts(candidates.filter(item => item.source === 'bookmarks'))
      }), [candidates])
      const sourceCandidates = useMemo(() => candidates.filter(item => item.source === source), [candidates, source])
      const sourceCounts = countsBySource[source] || xCandidateCounts([])
      const storedTheme = String(view?.theme || '').trim()
      const themeActive = Boolean(storedTheme)
      const matchMode = statusFilter === 'pending' && themeActive && themeFilter === 'matched'
      const pendingList = sourceCandidates.filter(item => item.status === 'pending')
      const matchedPending = pendingList.filter(item => item.themeMatched)
      const importedList = sourceCandidates.filter(item => item.status === 'imported')
      const ignoredList = sourceCandidates.filter(item => item.status === 'ignored')
      const base = statusFilter === 'imported' ? importedList
        : statusFilter === 'ignored' ? ignoredList
          : matchMode ? matchedPending : pendingList
      const needle = query.trim().toLocaleLowerCase()
      const filtered = base.filter(item => {
        if (!needle) return true
        return [item.text, item.author, item.authorHandle, ...(item.tags || []), ...(item.themeTerms || [])]
          .filter(Boolean).join(' ').toLocaleLowerCase().includes(needle)
      })
      const shown = filtered.slice(0, visibleCount)
      const remaining = filtered.length - shown.length
      const loadMore = () => setVisibleCount(current => Math.min(filtered.length, current + X_SYNC_BATCH))
      const onListScroll = event => {
        if (remaining <= 0) return
        const node = event.currentTarget
        if (node.scrollTop + node.clientHeight >= node.scrollHeight - 240) loadMore()
      }
      const visibleIds = new Set(filtered.map(item => item.id))
      const hiddenSelected = selected.size ? [...selected].filter(id => !visibleIds.has(id)).length : 0
      const selectableFiltered = filtered.filter(item => item.status === 'pending')
      const allSelectablePicked = selectableFiltered.length > 0 && selectableFiltered.every(item => selected.has(item.id))
      const cappedSelectPicked = selectableFiltered.length > X_SELECT_MAX && selectableFiltered.slice(0, X_SELECT_MAX).every(item => selected.has(item.id))
      const visiblePicked = statusFilter === 'pending' && (allSelectablePicked || cappedSelectPicked)
      const toggleVisible = () => {
        if (busy) return
        const selectable = selectableFiltered
        if (!selectable.length) return
        const current = selectedRef.current
        const next = new Set(current)
        if (visiblePicked) {
          for (const item of selectable) next.delete(item.id)
        } else {
          let limited = false
          for (const item of selectable) {
            if (next.size >= X_SELECT_MAX) { limited = true; break }
            next.add(item.id)
          }
          if (limited) notify?.(t('xSelectLimitReached'))
        }
        selectedRef.current = next
        setSelected(next)
      }

      const chooseSource = id => {
        if (source === id || running) return
        setSource(id)
        clearSelection()
        setStatusFilter('pending')
        themeTouched.current = false
        setThemeFilter(xDefaultThemeFilter(view, id))
        setVisibleCount(X_SYNC_BATCH)
        if (listRef.current) listRef.current.scrollTop = 0
      }

      const ignoreSelected = async () => {
        if (!selected.size || busy) return
        const ids = [...selectedRef.current]
        if (!ids.length) return
        setBusy(true)
        setError(null)
        try {
          const next = await request('/x/dismiss', { method: 'POST', body: { ids } })
          if (!alive.current) return
          applyView(next, true)
          clearSelection()
          notify?.(t('xIgnoredToast', { count: ids.length }))
        } catch (failure) { if (alive.current) setError(failure?.code || 'X_SYNC_FAILED') } finally {
          if (alive.current) setBusy(false)
        }
      }

      const restoreIds = async ids => {
        if (!ids.length || busy) return
        setBusy(true)
        setError(null)
        try {
          const next = await request('/x/restore', { method: 'POST', body: { ids } })
          if (!alive.current) return
          applyView(next, true)
          notify?.(t('xRestoredToast', { count: ids.length }))
        } catch (failure) { if (alive.current) setError(failure?.code || 'X_SYNC_FAILED') } finally {
          if (alive.current) setBusy(false)
        }
      }

      const importSelected = async () => {
        if (!selected.size || busy) return
        const ids = [...selectedRef.current]
        if (!ids.length) return
        setBusy(true)
        setError(null)
        try {
          const reply = await onImport(ids)
          if (!alive.current || !reply) return
          if (reply.x) applyView(reply.x, true)
          else void load(true)
          clearSelection()
        } catch (failure) { if (alive.current) setError(failure?.code || 'X_SYNC_FAILED') } finally {
          if (alive.current) setBusy(false)
        }
      }

      useEffect(() => {
        const current = selectedRef.current
        if (!current.size || !view) return
        const selectable = new Set((view.candidates || []).filter(item => xCandidateStatus(item) === 'pending').map(item => item.id))
        const next = new Set([...current].filter(id => selectable.has(id)))
        if (next.size === current.size) return
        selectedRef.current = next
        setSelected(next)
      }, [view])

      const last = view?.last?.[source] || null
      const lastError = last?.error && !error ? last.error : null
      const browserName = { chrome: 'Chrome', edge: 'Edge', safari: 'Safari', firefox: 'Firefox' }[view?.browser] || view?.browser || ''
      const lastText = last?.at && !last.error
        ? [
            t('xLast', { time: clock(last.at), videos: last.videos }),
            last.videos > 0 ? (last.added > 0 ? t('xLastAdded', { added: last.added }) : t('xLastNoNew')) : null
          ].filter(Boolean).join(' · ')
        : null
      const canStart = Boolean(view && view.available && view.browser && view.browser !== 'none' && !busy && !running && (source !== 'likes' || handle.trim()))
      const installDone = install?.status === 'done'
      const installFailed = install?.status === 'failed'
      const installStep = step => t({
        check: 'xInstallStepCheck', brew: 'xInstallStepBrew', python: 'xInstallStepPython',
        download: 'xInstallStepDownload', verify: 'xInstallStepVerify'
      }[step] || 'xInstallingTool')

      let emptyView = null
      if (view) {
        if (running && sourceCandidates.length === 0) {
          emptyView = {
            key: 'syncing', busy: true,
            title: t('xSyncingEmpty', { source: source === 'likes' ? t('xLikes') : t('xBookmarks') }),
            actions: []
          }
        } else if (needle && base.length > 0) {
          emptyView = {
            key: 'search', title: t('xNoMatchSearch', { query: query.trim() }),
            actions: [{ label: t('xClearSearch'), onClick: () => setQuery('') }]
          }
        } else if (matchMode) {
          emptyView = {
            key: 'matched', title: t('xMatchedEmpty', { theme: storedTheme }),
            hint: sourceCounts.pending > 0 ? t('xMatchedEmptyHint', { pending: sourceCounts.pending }) : null,
            actions: sourceCounts.pending > 0 ? [{ label: t('xViewAllPending'), onClick: () => { themeTouched.current = true; setThemeFilter('all') } }] : []
          }
        } else if (statusFilter === 'pending') {
          if (sourceCandidates.length === 0) {
            if (last?.at && last.videos > 0 && !last.error) {
              emptyView = { key: 'legacy', title: t('xLegacyEmpty', { videos: last.videos }), actions: canStart ? [{ label: t('xResync'), onClick: () => { void start() } }] : [] }
            } else if ((last?.at && !last.error) || last?.error) {
              emptyView = { key: 'none', title: last.error ? t('xNoCandidates') : t('xSyncedNoVideos', { fetched: last.fetched }), actions: canStart ? [{ label: t('xResync'), onClick: () => { void start() } }] : [] }
            } else {
              emptyView = { key: 'first', title: t('xNoCandidates'), actions: [] }
            }
          } else {
            const actions = []
            if (sourceCounts.imported) actions.push({ label: t('xViewImported'), onClick: () => setStatusFilter('imported') })
            if (sourceCounts.ignored) actions.push({ label: t('xViewIgnored'), onClick: () => setStatusFilter('ignored') })
            emptyView = {
              key: 'processed', title: t('xAllProcessed'),
              hint: t('xAllProcessedHint', { imported: sourceCounts.imported, ignored: sourceCounts.ignored }),
              actions
            }
          }
        } else if (statusFilter === 'imported') {
          emptyView = {
            key: 'imported', title: t('xImportedEmpty'), hint: t('xImportedEmptyHint'),
            actions: sourceCounts.pending > 0 ? [{ label: t('xViewPending'), onClick: () => setStatusFilter('pending') }] : []
          }
        } else {
          emptyView = {
            key: 'ignored', title: t('xIgnoredEmpty'), hint: t('xIgnoredEmptyHint'),
            actions: sourceCounts.pending > 0 ? [{ label: t('xViewPending'), onClick: () => setStatusFilter('pending') }] : []
          }
        }
      }

      return h(Dialog, { title: t('xSyncTitle'), closeLabel: t('close'), onClose, tall: true, className: 'vw-xsync-dialog' },
        h('form', { className: 'vw-xsync', onSubmit: start },
          h('div', { className: 'vw-xsync-controls' },
            h('p', { className: 'vw-note vw-xsync-hint' }, t('xSyncHint')),
            h('div', { className: 'vw-xsync-row' },
              h('div', { className: 'vw-xsync-field vw-xsync-source' },
                h('span', { className: 'vw-xsync-label' }, t('xSource')),
                h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('xSource') },
                  ['likes', 'bookmarks'].map(id => h('button', {
                    key: id, type: 'button', 'aria-pressed': source === id ? 'true' : 'false', disabled: Boolean(running),
                    onClick: () => chooseSource(id)
                  }, h(Icon, { name: id === 'likes' ? 'heart' : 'bookmark', size: 12 }), t(id === 'likes' ? 'xLikes' : 'xBookmarks'),
                    h('span', { className: 'vw-xsync-n' }, String(countsBySource[id]?.total || 0)))))),
              source === 'likes' ? h('label', { className: 'vw-xsync-field' },
                h('span', { className: 'vw-xsync-label' }, t('xHandle')),
                h('input', {
                  type: 'text', value: handle, maxLength: 16, placeholder: t('xHandlePlaceholder'), 'aria-label': t('xHandle'),
                  disabled: Boolean(running), onChange: event => setHandle(event.target.value)
                })) : null,
              h('label', { className: 'vw-xsync-field' },
                h('span', { className: 'vw-xsync-label' }, t('xTheme')),
                h('input', {
                  type: 'text', value: theme, maxLength: 40, placeholder: t('xThemePlaceholder'), 'aria-label': t('xTheme'),
                  disabled: Boolean(running), onChange: event => setTheme(event.target.value)
                })),
              h('div', { className: 'vw-xsync-field vw-xsync-limit' },
                h('span', { className: 'vw-xsync-label' }, t('xLimit')),
                h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('xLimit') },
                  [50, 100, 200, 500].map(value => h('button', {
                    key: value, type: 'button', 'aria-pressed': limit === value ? 'true' : 'false', disabled: Boolean(running),
                    onClick: () => setLimit(value)
                  }, String(value)))))),
            h('div', { className: 'vw-xsync-row vw-xsync-row-bottom' },
              h('span', { className: 'vw-note' }, `${t('xBrowser')} · ${view?.browser === 'none' ? t('xBrowserNone') : browserName}`),
              lastText ? h('span', { className: 'vw-note vw-xsync-last' }, lastText) : null,
              h('span', { className: 'vw-grow' }),
              view && !view.available && !installingTool ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => { void load() } }, h(Icon, { name: 'refresh', size: 12 }), t('xRecheck')) : null,
              running ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => { void cancel() } }, t('xCancel')) : null,
              h('button', { type: 'submit', className: 'vw-primary', disabled: !canStart, 'aria-busy': running || busy ? 'true' : undefined },
                busy ? t('xStarting') : running ? (elapsed > 0 ? t('xRunningElapsed', { seconds: elapsed }) : t('xRunning')) : t('xStart'))),
            view?.browser === 'none' ? h('div', { className: 'vw-xsync-notice' },
              h(Icon, { name: 'alert', size: 14 }), h('span', null, t('xNeedBrowser')),
              h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => { onClose(); onOpenSettings?.() } }, t('xOpenSettings'))) : null,
            view && !view.available ? h('div', {
              className: 'vw-xsync-notice vw-xinstall',
              'data-state': installingTool ? 'installing' : installFailed ? 'failed' : installDone ? 'done' : 'missing',
              role: 'status', 'aria-live': 'polite'
            },
              h(Icon, { name: installingTool ? 'refresh' : 'alert', size: 14 }),
              h('div', { className: 'vw-xinstall-copy', title: install?.detail || undefined },
                h('span', null, installingTool ? t('xInstallingTool') : installDone ? t('xInstalled') : installFailed ? t('xInstallFailed') : t('xNeedTool')),
                installingTool ? h('small', null, installStep(install?.step)) : null),
              installingTool ? h('span', { className: 'vw-xinstall-bar', 'aria-hidden': 'true' }, h('i', null))
                : !installDone ? h('button', {
                  type: 'button', className: 'vw-ghost vw-outline', 'data-action': 'install-tool',
                  onClick: () => { void startInstall() }
                }, h(Icon, { name: 'download', size: 12 }), installFailed ? t('xInstallRetry') : t('xInstallTool')) : null) : null,
            error ? h('p', { className: 'vw-note vw-warn-line', role: 'alert' }, failureText(t, error, t('xSyncFailed'))) : null,
            lastError ? h('p', { className: 'vw-note vw-warn-line', role: 'status' }, failureText(t, lastError, t('xSyncFailed'))) : null),
          h('div', { className: 'vw-xsync-listwrap' },
            h('div', { className: 'vw-xsync-tools' },
              h('div', { className: 'vw-seg vw-xsync-status', role: 'group', 'aria-label': t('xStatusFilter') },
                [['pending', 'xStatusPending'], ['imported', 'xStatusImported'], ['ignored', 'xStatusIgnored']].map(([id, key]) => h('button', {
                  key: id, type: 'button', 'aria-pressed': statusFilter === id ? 'true' : 'false',
                  onClick: () => {
                    setStatusFilter(id)
                    setVisibleCount(X_SYNC_BATCH)
                    if (listRef.current) listRef.current.scrollTop = 0
                  }
                }, t(key, { count: sourceCounts[id] })))),
              statusFilter === 'pending' && themeActive ? h('div', { className: 'vw-seg vw-xsync-theme', role: 'group', 'aria-label': t('xMatchFilter') },
                [['matched', 'xFilterTheme'], ['all', 'xFilterAll']].map(([id, key]) => h('button', {
                  key: id, type: 'button', 'aria-pressed': (matchMode ? 'matched' : 'all') === id ? 'true' : 'false',
                  onClick: () => {
                    themeTouched.current = true
                    setThemeFilter(id)
                    setVisibleCount(X_SYNC_BATCH)
                    if (listRef.current) listRef.current.scrollTop = 0
                  }
                }, t(key, { count: id === 'matched' ? sourceCounts.pendingMatched : sourceCounts.pending })))) : null,
              h('label', { className: 'vw-searchbox' },
                h(Icon, { name: 'search', size: 14 }),
                h('input', { type: 'search', className: 'vw-search', placeholder: t('xSearch'), 'aria-label': t('xSearch'), value: query, onChange: event => setQuery(event.target.value) })),
              h('span', { className: 'vw-grow' }),
              h('span', { className: 'vw-note vw-xsync-count' }, needle ? t('xCountFound', { count: filtered.length }) : t('xCandidateCount', { total: sourceCounts.total, pending: sourceCounts.pending })),
              statusFilter === 'ignored' && sourceCounts.ignored > 0 ? h('button', {
                type: 'button', className: 'vw-ghost vw-outline', disabled: busy,
                onClick: () => { void restoreIds(ignoredList.map(item => item.id)) }
              }, t('xRestoreAll')) : null,
              statusFilter === 'pending' && filtered.length ? h('button', { type: 'button', className: 'vw-ghost vw-outline', disabled: busy, onClick: toggleVisible }, visiblePicked ? t('xSelectNone') : t('xSelectAll')) : null),
            !view ? h('p', { className: 'vw-note' }, t('xStarting'))
              : filtered.length ? h('div', { className: 'vw-xsync-list', ref: listRef, onScroll: onListScroll },
                shown.map(item => h(XCandidateCard, {
                  key: item.id, t, item, status: item.status, picked: selected.has(item.id), onToggle: toggle, busy,
                  onRestore: item.status === 'ignored' ? () => { void restoreIds([item.id]) } : undefined
                })),
                remaining > 0 ? h('button', {
                  type: 'button', className: 'vw-ghost vw-outline vw-xsync-more', onClick: loadMore
                }, t('xLoadMore', { count: remaining })) : null)
                : h('div', { className: 'vw-empty-text vw-xsync-empty', 'data-empty': emptyView?.key || 'none' },
                  emptyView?.busy ? h('span', { className: 'vw-xinstall-bar', 'aria-hidden': 'true' }, h('i', null)) : null,
                  h('p', null, emptyView?.title || t('xNoCandidates')),
                  emptyView?.hint ? h('small', { className: 'vw-note' }, emptyView.hint) : null,
                  emptyView?.actions?.length ? h('div', { className: 'vw-xsync-empty-actions' },
                    emptyView.actions.map(action => h('button', {
                      key: action.label, type: 'button', className: 'vw-ghost vw-outline', onClick: action.onClick
                    }, action.label))) : null)),
          h('footer', { className: 'vw-xsync-foot' },
            h('span', { className: 'vw-xsync-count', role: 'status', 'aria-live': 'polite' }, t('xSelected', { count: selected.size, max: X_SELECT_MAX })),
            hiddenSelected > 0 ? h('span', { className: 'vw-note vw-xsync-hidden' }, t('xSelectedHidden', { count: hiddenSelected })) : null,
            selected.size ? h('button', { type: 'button', className: 'vw-ghost', disabled: busy, 'data-action': 'clear-selection', onClick: clearSelection }, t('xClearSelection')) : null,
            selected.size ? h('button', { type: 'button', className: 'vw-ghost vw-outline', disabled: busy, 'data-action': 'ignore-selected', onClick: () => { void ignoreSelected() } }, t('xIgnoreSelected')) : null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('close')),
            h('button', { type: 'button', className: 'vw-primary', disabled: !selected.size || busy, 'data-action': 'analyze-selected', onClick: () => { void importSelected() } },
              h(Icon, { name: 'download', size: 13 }), busy ? t('xAnalyzing') : (selected.size ? t('xAnalyzeCount', { count: selected.size }) : t('xAnalyze'))))))
    }

    function InspirationView({ t, notify, fail, onCount, onSettings }) {
      const inspo = useInspirations({ enabled: true })
      const [draft, setDraft] = useState('')
      const [adding, setAdding] = useState(false)
      const [importOpen, setImportOpen] = useState(false)
      const [xOpen, setXOpen] = useState(false)
      const [detailId, setDetailId] = useState(null)
      const [query, setQuery] = useState('')
      const [petFilter, setPetFilter] = useState('all')
      const [genreFilter, setGenreFilter] = useState('all')
      const [tagFilter, setTagFilter] = useState('')
      const items = inspo.items
      useEffect(() => { if (inspo.ready && onCount) onCount(items.length) }, [inspo.ready, items.length, onCount])
      const analyzed = useMemo(() => items.filter(item => item.analysis), [items])
      const totalPoints = useMemo(() => analyzed.reduce((sum, item) => sum + (item.analysis.funnyPoints?.length || 0), 0), [analyzed])
      const activeCount = items.filter(inspRunning).length
      const { petCounts, genreCounts, tagCounts } = useMemo(() => {
        const pets = new Map()
        const genres = new Map()
        const tags = new Map()
        for (const item of analyzed) {
          const analysis = item.analysis
          if (analysis.pet) pets.set(analysis.pet, (pets.get(analysis.pet) || 0) + 1)
          if (analysis.genre) genres.set(analysis.genre, (genres.get(analysis.genre) || 0) + 1)
          for (const tag of analysis.tags || []) tags.set(tag, (tags.get(tag) || 0) + 1)
        }
        return { petCounts: pets, genreCounts: genres, tagCounts: tags }
      }, [analyzed])
      const petOptions = ['all', ...INSP_PETS.filter(pet => petCounts.has(pet))]
      const genreOptions = ['all', ...INSP_GENRES.filter(genre => genreCounts.has(genre))]
      const tagOptions = useMemo(() => [...tagCounts.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0])).slice(0, 12), [tagCounts])
      const needle = query.trim().toLocaleLowerCase()
      const filtered = items.filter(item => {
        const analysis = item.analysis
        if (petFilter !== 'all' && analysis?.pet !== petFilter) return false
        if (genreFilter !== 'all' && analysis?.genre !== genreFilter) return false
        if (tagFilter && !(analysis?.tags || []).includes(tagFilter)) return false
        if (!needle) return true
        const haystack = [
          item.title, item.author, item.url, analysis?.summary, analysis?.hook, analysis?.idea,
          ...(analysis?.tags || []), ...((analysis?.funnyPoints || []).flatMap(point => [point.moment, point.why, point.craft]))
        ].filter(Boolean).join('\n').toLocaleLowerCase()
        return haystack.includes(needle)
      })
      const hasFilter = Boolean(query.trim() || petFilter !== 'all' || genreFilter !== 'all' || tagFilter)
      const clearFilters = () => { setQuery(''); setPetFilter('all'); setGenreFilter('all'); setTagFilter('') }
      const detailed = detailId ? items.find(item => item.id === detailId) || null : null
      useEffect(() => { if (detailId && inspo.ready && !detailed) setDetailId(null) }, [detailId, detailed, inspo.ready])
      const announce = reply => {
        const added = Number(reply?.added) || 0
        const skipped = Number(reply?.skipped) || 0
        if (added && skipped) notify(t('inspImportedSkipped', { count: added, skipped }))
        else if (added) notify(t('inspImported', { count: added }))
        else if (skipped) notify(t('inspAllSkipped'))
      }
      const addLinks = async text => {
        const reply = await request('/inspirations', { method: 'POST', body: { text } })
        if (Array.isArray(reply?.items)) inspo.apply(reply.items)
        else await inspo.load()
        announce(reply)
        return reply
      }
      const submitLink = async event => {
        event?.preventDefault?.()
        const text = draft.trim()
        if (!text || adding) return
        setAdding(true)
        try {
          await addLinks(text)
          setDraft('')
        } catch (error) { fail(error, t('inspAddFailed')) } finally { setAdding(false) }
      }
      const importLinks = async text => {
        try {
          await addLinks(text)
          return true
        } catch (error) {
          fail(error, t('inspImportFailed'))
          return false
        }
      }
      const importX = async ids => {
        try {
          const reply = await request('/x/import', { method: 'POST', body: { ids } })
          if (Array.isArray(reply?.items)) inspo.apply(reply.items)
          else await inspo.load()
          const added = Number(reply?.added) || 0
          const skipped = Number(reply?.skipped) || 0
          if (added && skipped) notify(t('xImportedSkipped', { count: added, skipped }))
          else if (added) notify(t('xImported', { count: added }))
          else if (skipped) notify(t('xAllSkipped'))
          return reply
        } catch (error) {
          fail(error, t('inspAddFailed'))
          return null
        }
      }
      const act = async (item, action, close = false) => {
        try {
          const reply = await request('/inspirations/action', { method: 'POST', body: { id: item.id, action } })
          if (Array.isArray(reply?.items)) inspo.apply(reply.items)
          else await inspo.load()
          if (action === 'delete') {
            notify(t('inspDeleted'))
            if (detailId === item.id) setDetailId(null)
          } else if (close && detailId === item.id) setDetailId(null)
        } catch (error) { fail(error) }
      }
      const tools = items.length ? h('div', { className: 'vw-insp-tools' },
        h('label', { className: 'vw-searchbox' },
          h(Icon, { name: 'search', size: 15 }),
          h('input', { className: 'vw-search', type: 'search', placeholder: t('inspSearch'), 'aria-label': t('inspSearch'), value: query, onChange: event => setQuery(event.target.value) })),
        petOptions.length > 1 ? h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('inspPet') },
          petOptions.map(id => h('button', { key: id, type: 'button', 'aria-pressed': petFilter === id ? 'true' : 'false', onClick: () => setPetFilter(id) }, id === 'all' ? t('inspAllPets') : id))) : null,
        genreOptions.length > 1 ? h('span', { className: 'vw-select' },
          h('select', { value: genreFilter, 'aria-label': t('inspGenreLabel'), onChange: event => setGenreFilter(event.target.value) },
            genreOptions.map(id => h('option', { key: id, value: id }, id === 'all' ? t('inspAllGenres') : id))),
          h(Icon, { name: 'chevron', size: 13 })) : null,
        h('span', { className: 'vw-grow' }),
        hasFilter ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: clearFilters }, t('inspClear')) : null,
        h('button', { type: 'button', className: 'vw-icon vw-square', title: t('refresh'), 'aria-label': t('refresh'), onClick: () => { void inspo.load() } }, h(Icon, { name: 'refresh', size: 15 }))) : null
      const tagRow = tagOptions.length ? h('div', { className: 'vw-chips', role: 'group', 'aria-label': t('inspTags') },
        h('span', { className: 'vw-chips-label', 'aria-hidden': 'true' }, t('inspTags')),
        tagOptions.map(([tag, count]) => h('button', {
          key: tag, type: 'button', className: 'vw-chip', 'data-state': tagFilter === tag ? 'include' : 'none',
          'aria-pressed': tagFilter === tag ? 'true' : 'false', onClick: () => setTagFilter(current => current === tag ? '' : tag)
        }, tag, h('span', null, count)))) : null
      return h('div', { className: 'vw-insp' },
        h('header', { className: 'vw-insp-head' },
          h('div', { className: 'vw-head-main' },
            h('h1', null, t('tab.inspirations')),
            h('p', { className: 'vw-sub' }, t('inspSub', { videos: items.length, points: totalPoints }))),
          h('div', { className: 'vw-insp-head-actions' },
            activeCount ? h('span', { className: 'vw-insp-live', role: 'status' }, t('inspActive', { n: activeCount })) : null,
            h('button', { type: 'button', className: 'vw-ghost vw-outline', 'data-action': 'x-sync', onClick: () => setXOpen(true) }, h(Icon, { name: 'heart', size: 14 }), t('xSync')),
            h('button', { type: 'button', className: 'vw-ghost vw-outline', 'data-action': 'batch-import', onClick: () => setImportOpen(true) }, h(Icon, { name: 'link', size: 14 }), t('inspImport')))),
        h('form', { className: 'vw-insp-add', onSubmit: submitLink },
          h('label', { className: 'vw-insp-addbox' },
            h(Icon, { name: 'link', size: 15 }),
            h('input', { type: 'text', value: draft, placeholder: t('inspPlaceholder'), 'aria-label': t('inspPlaceholder'), onChange: event => setDraft(event.target.value) })),
          h('button', { type: 'submit', className: 'vw-primary', disabled: adding || !draft.trim() }, adding ? t('inspAdding') : t('inspAdd'))),
        inspo.error ? h('p', { className: 'vw-note vw-warn-line', role: 'alert' }, failureText(t, inspo.error, t('inspAddFailed'))) : null,
        !inspo.ready ? h('div', { className: 'vw-insp-grid', 'aria-hidden': 'true' }, [0, 1, 2].map(index => h('div', { key: index, className: 'vw-sk-card' }, h('i', { className: 'vw-sk-a' }), h('i', { className: 'vw-sk-b' }), h('i', { className: 'vw-sk-c' }), h('i', { className: 'vw-sk-d' }))))
          : !items.length ? h('div', { className: 'vw-empty' },
            h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'paw', size: 22 })),
            h('h2', null, t('inspEmptyTitle')),
            h('p', null, t('inspEmptyText')),
            h('div', { className: 'vw-empty-actions' },
              h('button', { type: 'button', className: 'vw-primary', onClick: () => setXOpen(true) }, h(Icon, { name: 'heart', size: 14 }), t('xSync')),
              h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => setImportOpen(true) }, h(Icon, { name: 'link', size: 14 }), t('inspImport'))))
          : h(React.Fragment, null,
            tools, tagRow,
            filtered.length ? h('div', { className: 'vw-insp-grid' }, filtered.map(item => h(InspirationCard, {
              key: item.id, t, item, onOpen: () => setDetailId(item.id), onAction: action => { void act(item, action) }
            }))) : h('div', { className: 'vw-empty-text' },
              h('p', null, t('inspNoMatch')),
              h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: clearFilters }, t('inspClear')))),
        detailId && detailed ? h(Dialog, { title: detailed.title || t('inspDetail'), closeLabel: t('close'), onClose: () => setDetailId(null), tall: true, className: 'vw-insp-dialog' },
          h(InspirationDetail, {
            t, item: detailed, notify,
            onAction: action => { void act(detailed, action, action === 'delete') }
          })) : null,
        xOpen ? h(XSyncDialog, { t, onClose: () => setXOpen(false), notify, onImport: importX, onOpenSettings: onSettings }) : null,
        importOpen ? h(InspirationImportDialog, { t, onClose: () => setImportOpen(false), onSubmit: importLinks, notify, fail }) : null)
    }

    function PlayerDialog({ t, item, video, onClose, onAction, onStudio, onSummary }) {
      const ref = useRef(null)
      const [failed, setFailed] = useState(false)
      useTrap(ref)
      useEffect(() => setFailed(false), [item.id, item.mediaUrl])
      const playable = item.status === 'done' && item.mediaUrl && !failed
      const spec = specText(t, item)
      return h('div', { className: 'vw-player-scrim', onMouseDown: event => { if (event.target === event.currentTarget) onClose() } },
        h('div', { className: 'vw-player', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${t('player')} · ${item.title || item.id}`, tabIndex: -1, ref, 'data-dsh-no-drag': '', 'data-asset': item.id },
          h('header', { className: 'vw-player-head' },
            h('b', { title: item.title || '' }, item.title || fileName(item.file)),
            item.bvid ? h('a', { className: 'vw-ghost', href: bilibiliUrl(item.bvid), target: '_blank', rel: 'noreferrer' }, h(Icon, { name: 'external', size: 13 }), t('platform.bilibili')) : null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-icon', onClick: onClose, 'aria-label': t('close') }, h(Icon, { name: 'close', size: 15 }))),
          h('div', { className: 'vw-player-stage' },
            playable ? h('video', { key: item.mediaUrl, src: item.mediaUrl, controls: true, autoPlay: true, playsInline: true, poster: item.pic || undefined, onError: () => setFailed(true), 'aria-label': item.title || item.id })
              : h(React.Fragment, null,
                item.pic ? h('img', { src: item.pic, alt: '', referrerPolicy: 'no-referrer' }) : null,
                h('div', { className: 'vw-player-err', role: 'alert' },
                  h(Icon, { name: 'alert', size: 18 }),
                  h('p', null, item.exists === false ? t('error.MEDIA_NOT_FOUND') : t('playFailed')),
                  item.exists !== false ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction(item, 'reveal') }, h(Icon, { name: 'folder', size: 13 }), revealLabel(t)) : null)),
            h('span', { className: 'vw-stamp' },
              h('span', null, t(item.kind === 'render' ? 'libRenders' : 'libSources')),
              spec ? h('span', null, spec) : null)),
          h('footer', { className: 'vw-player-foot' },
            h('div', { className: 'vw-what' },
              h('h3', null, fileName(item.file) || item.title),
              h('p', null, [dirName(item.file), item.finishedAt ? t('finishedAt', { time: clock(item.finishedAt) }) : null].filter(Boolean).join(' · '))),
            h('div', { className: 'vw-row-actions' },
              item.kind === 'source' ? h('button', { type: 'button', className: 'vw-primary', onClick: () => onStudio(item.id) }, h(Icon, { name: 'scissors', size: 13 }), t('toStudio')) : null,
              h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onAction(item, 'reveal') }, h(Icon, { name: 'folder', size: 13 }), revealLabel(t)),
              video ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: () => onSummary(video.bvid) }, h(Icon, { name: 'spark', size: 13 }), t('viewSummary')) : null))))
    }
    function settleValue(raw, field) {
      let next = clampNumber(raw, field)
      if (field.integer) next = Math.round(next)
      return String(next)
    }

    function FxCard({ t, type, fx, problems, changed, changedParams, onToggle, onValue, onSettle }) {
      const on = fx.picked.includes(type)
      const blocked = !on && ((type === 'clean' && fx.picked.includes('jump')) || (type === 'jump' && fx.picked.includes('clean')))
      const values = fx.values[type]
      return h('div', { className: 'vw-fx', 'data-effect': type, 'data-on': on ? 'true' : 'false', 'data-blocked': blocked ? 'true' : 'false', 'data-changed': changed ? 'true' : undefined },
        h('button', {
          type: 'button', className: 'vw-fx-top', role: 'switch', 'aria-checked': on ? 'true' : 'false',
          'aria-disabled': blocked ? 'true' : undefined, onClick: () => { if (!blocked) onToggle(type) }
        },
        h('span', { className: 'vw-fx-ic' }, h(Icon, { name: FX_ICON[type], size: 13 })),
        h('span', { className: 'vw-fx-name' }, effectLabel(t, type), changed ? h('i', { className: 'vw-chg', role: 'img', 'aria-label': t('planChanged') }) : null, h('em', null, fxHint(t, type, values))),
        h('i', { className: 'vw-switch', 'aria-hidden': 'true' })),
        blocked ? h('p', { className: 'vw-fx-why' }, t(`effect.${type}.conflict`)) : null,
        on ? h('div', { className: 'vw-params' }, EFFECT_SPEC[type].map(field => {
          const id = `vw-fx-${type}-${field.key}`
          const issue = problems[`${type}.${field.key}`]
          const label = t(`param.${field.key}`)
          const moved = changedParams?.has(`${type}.${field.key}`)
          return h('div', { key: field.key, className: 'vw-param', 'data-param': field.key, 'data-changed': moved ? 'true' : undefined },
            h('label', { htmlFor: `${id}-n` }, label, moved ? h('i', { className: 'vw-chg', role: 'img', 'aria-label': t('planChanged') }) : null),
            h('span', { className: 'vw-param-value' },
              h('input', {
                id: `${id}-n`, type: 'number', inputMode: 'decimal', min: field.min, max: field.max, step: field.step,
                value: values[field.key], 'aria-invalid': issue ? 'true' : undefined, 'aria-describedby': issue ? id : undefined,
                onChange: event => onValue(type, field.key, event.target.value), onBlur: () => onSettle(type, field)
              }),
              PARAM_UNIT[field.key] ? h('small', null, PARAM_UNIT[field.key]) : null),
            h('input', {
              type: 'range', min: field.min, max: field.max, step: field.step, value: clampNumber(values[field.key], field),
              'aria-label': label, onChange: event => onValue(type, field.key, event.target.value)
            }),
            issue ? h('span', { id, className: 'vw-fx-error', role: 'alert' }, paramProblemText(t, issue.problem, field)) : null)
        })) : null)
    }

    const TRIM_GAP = 1
    const nextFrame = typeof requestAnimationFrame === 'function'
      ? callback => requestAnimationFrame(callback)
      : callback => setTimeout(callback, 16)
    const dropFrame = handle => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(handle) : clearTimeout(handle))

    /**
     * Pointer scrubbing plus in/out handles. `onScrub` covers both the playhead
     * and the handles: the first pauses playback. A pointer release always asks
     * the caller to play from the dropped position; dragging a trim handle
     * previews the kept window from its start. Drag visuals stay local to this
     * component, so a burst of pointer moves never re-renders the studio.
     */
    function Timeline({ t, total, cuts, silences, analysis, jump, clean, time, trim, film, changed, onSeek, onTrim, onScrub }) {
      const [drag, setDrag] = useState(null)
      const [draft, setDraft] = useState(null)
      const [draftTrim, setDraftTrim] = useState(null)
      const [hover, setHover] = useState(null)
      const active = useRef(null)
      const frame = useRef(0)
      const queued = useRef(null)
      const queuedTrim = useRef(null)
      const queuedHover = useRef(undefined)
      const draftRef = useRef(null)
      const trimRef = useRef(trim)
      if (!active.current) trimRef.current = trim
      const viewed = draftTrim || trim
      const head = draft ?? time
      const gap = Math.min(TRIM_GAP, Math.max(0.5, total / 4))
      const pct = value => `${Math.max(0, Math.min(100, (value / total) * 100))}%`
      const width = item => `${Math.max(0.3, ((item.end - item.start) / total) * 100)}%`
      const ready = total > 0
      const from = ready ? Math.max(0, Math.min(viewed.in, (viewed.out ?? total) - gap)) : 0
      const to = ready ? Math.min(total, Math.max(viewed.out ?? total, from + gap)) : 0
      const trimmed = ready && (from > 0.01 || to < total - 0.01)
      const at = event => {
        const box = event.currentTarget.getBoundingClientRect()
        if (!(box.width > 0)) return null
        return Math.max(0, Math.min(total, ((event.clientX - box.left) / box.width) * total))
      }
      const flush = () => {
        frame.current = 0
        const value = queued.current
        const nextTrim = queuedTrim.current
        const tip = queuedHover.current
        queued.current = null
        queuedTrim.current = null
        queuedHover.current = undefined
        if (nextTrim) setDraftTrim(nextTrim)
        if (tip !== undefined) setHover(tip)
        if (value == null) return
        draftRef.current = value
        setDraft(value)
        onSeek?.(value, { commit: false })
      }
      const schedule = () => {
        if (frame.current) return
        frame.current = nextFrame(flush)
      }
      const apply = value => {
        const kind = active.current
        let next = Math.max(0, Math.min(total, value))
        let nextTrim = null
        if (kind === 'in' || kind === 'out') {
          const base = trimRef.current
          nextTrim = kind === 'in'
            ? { in: Math.max(0, Math.min(value, (base.out ?? total) - gap)), out: base.out }
            : { in: base.in, out: Math.min(total, Math.max(value, base.in + gap)) }
          trimRef.current = nextTrim
          next = kind === 'in' ? nextTrim.in : Math.min(nextTrim.out, Math.max(nextTrim.in, value))
        }
        return { value: next, trim: nextTrim }
      }
      const move = event => {
        const value = at(event)
        if (value === null) return
        if (active.current) {
          const next = apply(value)
          queued.current = next.value
          if (next.trim) queuedTrim.current = next.trim
        } else {
          queuedHover.current = value
        }
        schedule()
      }
      const start = event => {
        if (!ready || event.button > 0) return
        event.stopPropagation()
        const handle = event.target.closest?.('[data-handle]')?.getAttribute('data-handle') || 'play'
        const value = at(event)
        if (value === null) return
        event.preventDefault()
        event.currentTarget.setPointerCapture?.(event.pointerId)
        setDrag(handle)
        active.current = handle
        event.currentTarget.focus?.()
        onScrub?.(true)
        const next = apply(value)
        draftRef.current = next.value
        setDraft(next.value)
        if (next.trim) setDraftTrim(next.trim)
        onSeek?.(next.value, { commit: false })
      }
      const release = () => {
        if (!active.current) return
        const kind = active.current
        if (frame.current) { dropFrame(frame.current); frame.current = 0 }
        const last = queued.current
        const lastTrim = queuedTrim.current
        queued.current = null
        queuedTrim.current = null
        queuedHover.current = undefined
        const final = last ?? draftRef.current
        setDrag(null)
        active.current = null
        const nextTrim = kind === 'in' || kind === 'out' ? (lastTrim || trimRef.current) : null
        if (nextTrim) onTrim?.(nextTrim)
        setDraftTrim(null)
        setDraft(null)
        const target = nextTrim ? Math.max(0, Math.min(nextTrim.in, (nextTrim.out ?? total) - gap)) : final
        if (target != null) onSeek?.(target, { commit: true, play: true })
        onScrub?.(false)
      }
      const key = event => {
        if (!ready) return
        if (event.target.closest?.('[data-handle]')) return
        if (event.key === 'Home' || event.key === 'End') {
          event.preventDefault()
          onSeek(event.key === 'Home' ? from : to)
          return
        }
        const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
        if (!delta) return
        event.preventDefault()
        onSeek(Math.max(from, Math.min(to, head + delta * (event.shiftKey ? 5 : 1))))
      }
      const focus = value => {
        const resume = onScrub?.(true) === true
        onSeek(value)
        if (resume) onScrub?.(false)
      }
      const handle = (kind, value, label) => h('span', {
        className: `vw-tl-handle vw-tl-${kind}`, style: { left: pct(value) }, 'data-handle': kind,
        role: 'slider', tabIndex: 0, 'aria-label': label, 'aria-orientation': 'horizontal',
        'aria-valuemin': 0, 'aria-valuemax': Math.round(total), 'aria-valuenow': Math.round(value * 10) / 10,
        'aria-valuetext': timecode(value),
        onKeyDown: event => {
          const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
          if (!delta) return
          event.preventDefault()
          event.stopPropagation()
          if (kind === 'in') {
            const next = Math.max(0, Math.min(value + delta, to - gap))
            onTrim({ in: next, out: trimRef.current.out })
            focus(Math.max(value, next))
          } else {
            const next = Math.min(total, Math.max(value + delta, from + gap))
            onTrim({ in: trimRef.current.in, out: next })
            focus(Math.min(value, next))
          }
        }
      }, h('span', { className: 'vw-tl-grip', 'aria-hidden': 'true' }))
      return h('div', { className: 'vw-timeline-wrap' },
        h('div', {
          className: 'vw-timeline', role: 'slider', tabIndex: 0, 'data-drag': drag || undefined,
          'data-film': film ? 'true' : undefined,
          'aria-label': t('timeline'), 'aria-orientation': 'horizontal',
          'aria-valuemin': 0, 'aria-valuemax': Math.round(total), 'aria-valuenow': Math.round(head * 10) / 10,
          'aria-valuetext': timecode(head),
          onPointerDown: start, onPointerMove: move,
          onPointerUp: release, onPointerCancel: release, onLostPointerCapture: release,
          onPointerLeave: () => { if (!drag) setHover(null) },
          onKeyDown: key
        },
        h('i', { className: 'vw-tl-base' }),
        film ? h('i', { className: 'vw-tl-film', style: { backgroundImage: `url("${film}")` }, 'aria-hidden': 'true' }) : null,
        h('i', { className: 'vw-tl-wave' }),
        ready ? silences.map((item, index) => h('i', { key: `s${index}`, className: 'vw-tl-silence', style: { left: pct(item.start), width: width(item) } })) : null,
        ready ? cuts.map((item, index) => h('i', { key: `c${index}`, className: 'vw-tl-remove', style: { left: pct(item.start), width: width(item) } })) : null,
        ready && from > 0.01 ? h('i', { className: 'vw-tl-dim', style: { left: 0, width: pct(from) } }) : null,
        ready && to < total - 0.01 ? h('i', { className: 'vw-tl-dim', style: { left: pct(to), right: 0 } }) : null,
        ready ? handle('in', viewed.in, t('trimIn')) : null,
        ready ? handle('out', viewed.out ?? to, t('trimOut')) : null,
        ready ? h('i', { className: `vw-tl-head${drag ? ' vw-tl-drag' : ''}`, style: { left: pct(head) } }) : null,
        hover !== null && ready ? h('span', { className: 'vw-tl-tip', style: { left: pct(hover) }, 'aria-hidden': 'true' }, timecode(hover)) : null),
        h('p', { className: 'vw-tl-legend' },
          h('span', null, h('i', { className: 'vw-lg-keep' }), t('keep')),
          trimmed ? h('span', { className: 'vw-tl-window', 'data-changed': changed ? 'true' : undefined },
            h('i', { className: 'vw-lg-window' }), `${timecode(from)} – ${timecode(to)}`,
            changed ? h('i', { className: 'vw-chg', role: 'img', 'aria-label': t('planChanged') }) : null) : null,
          jump ? h('span', null, h('i', { className: 'vw-lg-remove' }), t('jumpRemoved', { count: cuts.length })) : null,
          clean ? h('span', { 'data-analysis': analysis.status, role: analysis.status === 'error' ? 'alert' : undefined },
            h('i', { className: 'vw-lg-silence' }),
            analysis.status === 'loading' ? t('analyzing')
              : analysis.status === 'error' ? `${t('analyzeFailed')} · ${failureText(t, analysis.error, '')}`
                : t('silenceFound', { count: silences.length })) : null))
    }

    function Queue({ t, items, records, project, onAction, onClear, onPackage }) {
      const activeCount = items.filter(isActive).length
      const doneCount = items.filter(item => item.status === 'done').length
      const status = item => item.status === 'running' ? `${percent(item.progress)}%` : t(STATUS_KEY[item.status] || item.status)
      const action = item => item.status === 'done' ? ['folder', revealLabel(t), 'reveal']
        : RETRY_RENDER.has(item.status) ? ['refresh', t('retry'), 'retry']
          : isActive(item) ? ['close', t('cancelDownload'), 'cancel'] : null
      return h('section', { className: 'vw-queue', 'aria-label': t('queue') },
        h('div', { className: 'vw-queue-head' },
          h('b', null, t('queue')),
          h('span', null, t('queueCounts', { active: activeCount, done: doneCount })),
          h('span', { className: 'vw-grow' }),
          items.some(item => item.status === 'done' || item.status === 'failed' || item.status === 'cancelled')
            ? h('button', { type: 'button', className: 'vw-queue-clear', onClick: onClear }, t('renderClear')) : null),
        items.length ? h('ul', { className: 'vw-queue-list' }, items.map(item => {
          const act = action(item)
          const effects = effectList(t, item.effects).join(' + ')
          const when = item.status === 'failed' || item.status === 'cancelled' ? itemError(t, item)
            : item.finishedAt ? clock(item.finishedAt) : item.createdAt ? clock(item.createdAt) : null
          const aspect = aspectOf(item, (records || []).find(entry => entry.id === item.id))
          const packable = item.status === 'done' && onPackage && project && projectHas(project, item)
          return h('li', { key: item.id, className: 'vw-q-row', 'data-render': item.id, 'data-status': item.status },
            h(Thumb, { item }),
            h('span', { className: 'vw-q-info' },
              h('b', { title: item.title || '' }, item.title || fileName(item.file) || item.id),
              h('span', null, aspect ? h('em', { className: 'vw-aspect-tag', 'data-aspect': aspect }, aspect) : null, [effects, when].filter(Boolean).join(' · '))),
            packable ? h('button', { type: 'button', className: 'vw-q-pack', 'data-action': 'package', onClick: () => onPackage(project.id) },
              h(Icon, { name: 'doc', size: 11 }), t('pack.open')) : null,
            h('span', { className: 'vw-q-bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${item.status === 'done' ? 100 : percent(item.progress)}%` } })),
            h('span', { className: 'vw-q-status' }, status(item)),
            act ? h('button', { type: 'button', className: 'vw-q-act', onClick: () => onAction(item, act[2]), 'aria-label': act[1], title: act[1] }, h(Icon, { name: act[0], size: 12 })) : h('span', { className: 'vw-q-act' }))
        })) : h('p', { className: 'vw-q-empty' }, t('queueEmpty')))
    }

    function StudioView({ t, sources, renders, records, project, selectedId, onSelect, onSubmit, onAction, onClear, onBoard, onPackage, notify, onRefresh, focusPlan, onFocusPlan }) {
      const [fx, setFx] = useState(initialEffects)
      const projectId = project?.id || null
      const [aspect, setAspect] = useState(projectId ? '9:16' : 'source')
      const [fit, setFit] = useState('pad')
      useEffect(() => { setAspect(projectId ? '9:16' : 'source') }, [projectId])
      const [compare, setCompare] = useState('before')
      const [analysis, setAnalysis] = useState({ key: null, status: 'idle', silences: [], duration: null, error: null })
      const [time, setTime] = useState(0)
      const [mediaDuration, setMediaDuration] = useState(null)
      const [trim, setTrim] = useState({ in: 0, out: null })
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const [plans, setPlans] = useState(null)
      const [planId, setPlanId] = useState(null)
      const [planError, setPlanError] = useState(null)
      const [renaming, setRenaming] = useState(false)
      const [nameDraft, setNameDraft] = useState('')
      const videoRef = useRef(null)
      const mediaRef = useRef({ ready: false, cache: new Map() })
      const [playSrc, setPlaySrc] = useState(null)
      const [mediaLoading, setMediaLoading] = useState(false)
      const scrubRef = useRef(false)
      const resumeRef = useRef(false)
      const seekQueue = useRef({
        target: null, want: null, writing: null, inflight: false, attempts: 0, retries: 0,
        watchdog: 0, gapTimer: 0, recoverTimer: 0, lastAt: 0, commit: false, play: false,
        recover: false, recoverTarget: null
      })
      const SEEK_GAP = 100
      const ready = sources.filter(item => item.status === 'done' && item.exists !== false)
      const source = ready.find(item => item.id === selectedId) || ready[0] || null
      const plansOn = Array.isArray(plans)
      const sourcePlans = plansOn ? plans.filter(item => item?.downloadId === source?.id) : []
      const plan = sourcePlans.find(item => item.id === planId) || null
      const planRender = plan ? renders.find(item => item.planId === plan.id && item.status === 'done' && item.mediaUrl && item.exists !== false) : null
      const output = planRender || (source ? renders.find(item => item.downloadId === source.id && item.status === 'done' && item.mediaUrl && item.exists !== false) : null)
      const queue = renders
      useEffect(() => { setTime(0); setMediaDuration(null); setTrim({ in: 0, out: null }); setCompare('before'); setError(null) }, [source?.id])

      const loadPlans = async () => {
        try {
          const reply = await request('/plans')
          setPlans(Array.isArray(reply?.plans) ? reply.plans : null)
        } catch { setPlans(null) }
      }
      useEffect(() => { void loadPlans() }, [])
      useEffect(() => {
        if (!plansOn) return
        const list = plans.filter(item => item?.downloadId === source?.id)
        const wanted = focusPlan?.planId && list.some(item => item.id === focusPlan.planId) ? focusPlan.planId : null
        if (wanted) { setPlanId(wanted); onFocusPlan?.(); return }
        if (planId && list.some(item => item.id === planId)) return
        setPlanId(list[0]?.id || null)
      }, [plans, source?.id, focusPlan?.planId])
      const hydrated = useRef('')
      useEffect(() => {
        if (!plan) return
        const key = `${plan.id}|${plan.updatedAt || plan.createdAt || ''}`
        if (hydrated.current === key) return
        hydrated.current = key
        setFx(fxFromEffects(plan.effects))
        setAspect(PLAN_ASPECTS.includes(plan.aspect) ? plan.aspect : 'source')
        setFit(PLAN_FITS.includes(plan.fit) ? plan.fit : 'pad')
        const start = Number(plan.trim?.start)
        const end = Number(plan.trim?.end)
        setTrim(Number.isFinite(start) && Number.isFinite(end) && end > start ? { in: start, out: end } : { in: 0, out: null })
        setRenaming(false)
      }, [plan?.id, plan?.updatedAt])

      const problems = effectProblems(fx)
      const invalid = Object.keys(problems).length > 0
      const chosen = EFFECT_ORDER.filter(type => fx.picked.includes(type))
      const total = mediaDuration || source?.duration || analysis.duration || 0
      const gap = Math.min(TRIM_GAP, Math.max(0.5, total / 4))
      const from = total > 0 ? Math.max(0, Math.min(trim.in, (trim.out ?? total) - gap)) : 0
      const to = total > 0 ? Math.min(total, Math.max(trim.out ?? total, from + gap)) : 0
      const trimmed = total > 0 && (from > 0.01 || to < total - 0.01)
      const span = Math.max(0, to - from)
      const trimWindow = trimmed ? { start: from, end: to } : null
      const value = (type, key) => Number(fx.values[type][key])
      const jumpOn = chosen.includes('jump')
      const cleanOn = chosen.includes('clean')
      const cuts = jumpOn && !problems['jump.every'] && !problems['jump.drop'] ? jumpSegments(span, value('jump', 'every'), value('jump', 'drop')).map(item => ({ start: item.start + from, end: item.end + from })) : []
      const analysisKey = source && cleanOn && !problems['clean.threshold'] && !problems['clean.minSilence']
        ? `${source.id}|${value('clean', 'threshold')}|${value('clean', 'minSilence')}` : null
      const silences = cleanOn && analysis.key === analysisKey && analysis.status === 'done' ? analysis.silences
        .map(item => ({ start: Math.max(from, item.start), end: Math.min(to, item.end) }))
        .filter(item => item.end - item.start > 0.01) : []
      const removed = [...cuts, ...silenceCuts(silences, problems['clean.padding'] ? 0 : value('clean', 'padding'))].reduce((sum, item) => sum + (item.end - item.start), 0)

      const baseEffects = plan ? plan.effects || [] : []
      const baseWindow = plan ? planWindowOf(plan.trim, total) : null
      const baseAspect = plan ? (PLAN_ASPECTS.includes(plan.aspect) ? plan.aspect : 'source') : (projectId ? '9:16' : 'source')
      const baseFit = plan ? (PLAN_FITS.includes(plan.fit) ? plan.fit : 'pad') : 'pad'
      const draftWindow = trimWindow ? trimWindowOf(from, to, trimmed) : null
      const effectsDirty = plansOn && !sameEffects(planEffectsOf(fx), baseEffects)
      const trimDirty = plansOn && !sameTrim(draftWindow, baseWindow)
      const aspectDirty = plansOn && aspect !== baseAspect
      const fitDirty = plansOn && aspect !== 'source' && fit !== baseFit
      const dirty = effectsDirty || trimDirty || aspectDirty || fitDirty
      const planAction = dirty ? 'planRenderChanges' : plan && plan.lastRenderId ? 'planLatest' : 'planRender'
      const canRenderPlan = plansOn && (dirty || Boolean(plan && !plan.lastRenderId))
      const changedFx = new Set(plan ? EFFECT_ORDER.filter(type => {
        const saved = baseEffects.find(effect => effect?.type === type)
        if (Boolean(saved) !== fx.picked.includes(type)) return true
        if (!saved) return false
        return EFFECT_SPEC[type].some(field => Number(fx.values[type][field.key]) !== storedEffectValue(saved, field))
      }) : [])
      const changedParams = new Set()
      if (plansOn) for (const type of fx.picked) {
        const saved = baseEffects.find(effect => effect?.type === type)
        if (!saved) continue
        for (const field of EFFECT_SPEC[type]) {
          if (Number(fx.values[type][field.key]) !== storedEffectValue(saved, field)) changedParams.add(`${type}.${field.key}`)
        }
      }

      useEffect(() => {
        if (!analysisKey) return
        const [downloadId, threshold, minSilence] = analysisKey.split('|')
        const controller = new AbortController()
        setAnalysis(current => ({ ...current, key: analysisKey, status: 'loading', error: null }))
        const timer = setTimeout(async () => {
          try {
            const query = new URLSearchParams({ downloadId, threshold, minSilence })
            const data = await request(`/analyze?${query}`, { signal: controller.signal })
            setAnalysis({
              key: analysisKey, status: 'done', error: null, duration: Number.isFinite(data?.duration) ? data.duration : null,
              silences: (Array.isArray(data?.silences) ? data.silences : []).filter(item => Number.isFinite(item?.start) && Number.isFinite(item?.end) && item.end > item.start)
            })
          } catch (failure) {
            if (failure?.name === 'AbortError') return
            setAnalysis({ key: analysisKey, status: 'error', error: failure?.code || 'UNAVAILABLE', silences: [], duration: null })
          }
        }, ANALYZE_DELAY)
        return () => { clearTimeout(timer); controller.abort() }
      }, [analysisKey])

      const toggle = type => setFx(current => {
        if (current.picked.includes(type)) return { ...current, picked: current.picked.filter(item => item !== type) }
        const rival = type === 'clean' ? 'jump' : type === 'jump' ? 'clean' : null
        return { ...current, picked: [...current.picked.filter(item => item !== rival), type] }
      })
      const update = (type, key, next) => setFx(current => ({ ...current, values: { ...current.values, [type]: { ...current.values[type], [key]: next } } }))
      const settle = (type, field) => setFx(current => ({ ...current, values: { ...current.values, [type]: { ...current.values[type], [field.key]: settleValue(current.values[type][field.key], field) } } }))
      const submit = async () => {
        if (!source || !chosen.length || invalid || busy) return
        setBusy(true)
        setError(null)
        try {
          await onSubmit({
            downloadId: source.id,
            effects: chosen.map(type => ({ type, ...Object.fromEntries(EFFECT_SPEC[type].map(field => [field.key, Number(fx.values[type][field.key])])) })),
            ...(trimWindow ? { trim: { start: Number(from.toFixed(3)), end: Number(to.toFixed(3)) } } : {}),
            ...(aspect !== 'source' || projectId ? { aspect, fit } : {}),
            ...(projectId ? { projectId } : {})
          })
        } catch (failure) { setError(failure?.code || 'RENDER_FAILED') } finally { setBusy(false) }
      }
      const planBody = () => ({
        effects: planEffectsOf(fx),
        trim: trimWindow ? { start: Number(from.toFixed(3)), end: Number(to.toFixed(3)) } : null,
        aspect, fit
      })
      const storePlan = next => {
        if (!next || typeof next.id !== 'string') return
        setPlans(current => {
          const list = Array.isArray(current) ? current : []
          return list.some(item => item.id === next.id) ? list.map(item => item.id === next.id ? next : item) : [next, ...list]
        })
      }
      const defaultPlanName = () => `${t('planUntitled')} ${sourcePlans.length + 1}`
      const createPlan = async seed => {
        if (!source) return null
        setPlanError(null)
        try {
          const reply = await request('/plans', {
            method: 'POST',
            body: { downloadId: source.id, name: defaultPlanName(), ...(projectId ? { projectId } : {}), ...(seed || planBody()) }
          })
          if (reply?.plan) { storePlan(reply.plan); setPlanId(reply.plan.id) }
          return reply?.plan || null
        } catch (failure) { setPlanError(failure?.code || 'PLAN_FAILED'); return null }
      }
      /** Saves the draft into the active plan (or a new one), then queues exactly that plan. */
      const renderPlan = async () => {
        if (!source || busy || invalid || (!dirty && plan?.lastRenderId)) return
        setBusy(true)
        setPlanError(null)
        try {
          let saved = plan
          if (saved && dirty) {
            const reply = await request('/plans/update', { method: 'POST', body: { id: saved.id, ...planBody() } })
            saved = reply?.plan || saved
            storePlan(saved)
          } else if (!saved) {
            saved = await createPlan()
            if (!saved) return
          }
          const reply = await request('/plans/render', { method: 'POST', body: { id: saved.id } })
          if (reply?.plan) storePlan(reply.plan)
          setPlanId(saved.id)
          notify?.(t('renderQueuedToast'))
          onRefresh?.()
          await loadPlans()
        } catch (failure) { setPlanError(failure?.code || 'RENDER_FAILED') } finally { setBusy(false) }
      }
      const renamePlan = async name => {
        setRenaming(false)
        const clean = String(name || '').trim().slice(0, 60)
        if (!plan || !clean || clean === plan.name) return
        setPlanError(null)
        try {
          const reply = await request('/plans/update', { method: 'POST', body: { id: plan.id, name: clean } })
          storePlan(reply?.plan || { ...plan, name: clean })
        } catch (failure) { setPlanError(failure?.code || 'PLAN_FAILED') }
      }
      const duplicatePlan = async () => {
        if (!plan) return
        setPlanError(null)
        const base = plan.name || t('planUntitled')
        let index = 2
        while (sourcePlans.some(item => item.name === `${base} (${index})`)) index += 1
        try {
          const reply = await request('/plans', {
            method: 'POST',
            body: {
              downloadId: plan.downloadId, name: `${base} (${index})`,
              effects: plan.effects || [], trim: plan.trim || null, aspect: plan.aspect || 'source', fit: plan.fit || 'pad',
              ...(plan.projectId ? { projectId: plan.projectId } : {})
            }
          })
          if (reply?.plan) { storePlan(reply.plan); setPlanId(reply.plan.id) }
        } catch (failure) { setPlanError(failure?.code || 'PLAN_FAILED') }
      }
      const deletePlan = async () => {
        if (!plan || !window.confirm(t('planConfirmDelete'))) return
        setPlanError(null)
        try {
          const reply = await request('/plans/delete', { method: 'POST', body: { id: plan.id } })
          setPlans(Array.isArray(reply?.plans) ? reply.plans : (plans || []).filter(item => item.id !== plan.id))
          setPlanId(null)
          notify?.(t('planDeleted'))
        } catch (failure) { setPlanError(failure?.code || 'PLAN_FAILED') }
      }
      /**
       * One seek may be in flight at a time. Pointer scrubbing fires far faster
       * than the decoder can settle a random seek, so moves only replace the
       * target; the next `seeked` event drains it. A queued `play` starts only
       * after the write is confirmed by the media element. Starting playback
       * while a seek is still pending (or while the element sits at `ended`)
       * lets Chromium restart from zero and cancel the seek, which made a
       * released drag look frozen.
       */
      const SEEK_SETTLE = 0.3
      const SEEK_WATCHDOG = 3000
      const startPlay = () => {
        const queue = seekQueue.current
        const node = videoRef.current
        if (!node) return
        if (!mediaRef.current.ready) { queue.play = true; return }
        if (queue.inflight || queue.writing != null || queue.target != null || queue.recover) { queue.play = true; return }
        if (!node.paused) return
        let result = null
        try { result = node.play() } catch { return }
        Promise.resolve(result).then(() => { seekQueue.current.retries = 0 }).catch(() => {
          const pending = seekQueue.current
          if (pending.inflight || pending.writing != null || pending.target != null || pending.recover) { pending.play = true; return }
          if (pending.retries >= 1) return
          pending.retries += 1
          pending.play = true
          setTimeout(() => {
            const next = seekQueue.current
            if (!next.play) return
            next.play = false
            startPlay()
          }, 180)
        })
      }
      const armWatchdog = () => {
        const queue = seekQueue.current
        if (queue.watchdog) clearTimeout(queue.watchdog)
        queue.watchdog = setTimeout(() => {
          queue.watchdog = 0
          if (!queue.inflight) return
          const node = videoRef.current
          const current = Number.isFinite(node?.currentTime) ? node.currentTime : 0
          if (queue.writing != null && Math.abs(current - queue.writing) <= SEEK_SETTLE && !node?.seeking) {
            settleSeek()
            return
          }
          if (queue.attempts < 2 && queue.writing != null) {
            queue.inflight = false
            queue.target = queue.writing
            queue.writing = null
            queue.commit = true
            pumpSeek()
            return
          }
          recoverSeek(queue.writing)
        }, SEEK_WATCHDOG)
      }
      const pumpSeek = () => {
        const queue = seekQueue.current
        const node = videoRef.current
        if (!node || queue.recover) return
        if (!mediaRef.current.ready) return
        if (queue.inflight) return
        if (queue.target == null) {
          if (queue.play) { queue.play = false; startPlay() }
          return
        }
        if (!queue.commit && queue.lastAt) {
          const wait = SEEK_GAP - (Date.now() - queue.lastAt)
          if (wait > 0) {
            if (!queue.gapTimer) queue.gapTimer = setTimeout(() => { queue.gapTimer = 0; pumpSeek() }, wait)
            return
          }
        }
        const target = queue.target
        queue.target = null
        queue.commit = false
        const current = Number.isFinite(node.currentTime) ? node.currentTime : 0
        if (Math.abs(current - target) <= 0.002 && !node.seeking) {
          queue.attempts = 0
          queue.want = null
          if (queue.play) { queue.play = false; startPlay() }
          return
        }
        queue.inflight = true
        queue.writing = target
        queue.attempts += 1
        queue.lastAt = Date.now()
        try { node.currentTime = target } catch {
          queue.inflight = false
          queue.writing = null
          if (queue.attempts < 2) { queue.target = target; queue.commit = true; pumpSeek() }
          else recoverSeek(target)
          return
        }
        armWatchdog()
      }
      const finishRecover = landed => {
        const queue = seekQueue.current
        const node = videoRef.current
        queue.recover = false
        queue.recoverTarget = null
        queue.inflight = false
        queue.writing = null
        queue.attempts = 0
        if (queue.recoverTimer) { clearTimeout(queue.recoverTimer); queue.recoverTimer = 0 }
        if (queue.play && landed) { queue.play = false; startPlay(); return }
        queue.play = false
        if (!landed && node) setTime(Number.isFinite(node.currentTime) ? node.currentTime : 0)
      }
      const recoverSeek = target => {
        const queue = seekQueue.current
        const node = videoRef.current
        if (!node) return
        queue.recover = true
        queue.recoverTarget = Number.isFinite(target) ? target : queue.want
        queue.inflight = false
        queue.writing = null
        queue.target = null
        queue.attempts = 0
        if (queue.watchdog) { clearTimeout(queue.watchdog); queue.watchdog = 0 }
        if (queue.recoverTimer) clearTimeout(queue.recoverTimer)
        try { node.load() } catch { finishRecover(false); return }
        queue.recoverTimer = setTimeout(() => {
          queue.recoverTimer = 0
          if (!seekQueue.current.recover) return
          const current = Number.isFinite(videoRef.current?.currentTime) ? videoRef.current.currentTime : 0
          const target = seekQueue.current.recoverTarget
          finishRecover(target != null && Math.abs(current - target) <= SEEK_SETTLE)
        }, 5000)
      }
      const settleSeek = () => {
        const queue = seekQueue.current
        const node = videoRef.current
        if (queue.watchdog) { clearTimeout(queue.watchdog); queue.watchdog = 0 }
        if (!node) { queue.inflight = false; queue.writing = null; return }
        const current = Number.isFinite(node.currentTime) ? node.currentTime : 0
        if (queue.recover) {
          const target = queue.recoverTarget
          if (target == null || Math.abs(current - target) <= SEEK_SETTLE) { finishRecover(true); return }
          if (queue.attempts < 2) {
            queue.inflight = true
            queue.writing = target
            queue.attempts += 1
            try { node.currentTime = target } catch { finishRecover(false); return }
            armWatchdog()
          }
          return
        }
        if (!queue.inflight) { pumpSeek(); return }
        const writing = queue.writing
        if (writing != null && Math.abs(current - writing) > SEEK_SETTLE) {
          if (queue.attempts < 2) {
            queue.inflight = false
            queue.writing = null
            queue.target = writing
            queue.commit = true
            pumpSeek()
            return
          }
          if (node.error) { recoverSeek(writing); return }
          queue.inflight = false
          queue.writing = null
          queue.attempts = 0
          queue.want = null
          setTime(current)
          pumpSeek()
          return
        }
        queue.inflight = false
        queue.writing = null
        queue.attempts = 0
        queue.want = null
        pumpSeek()
      }
      const seek = (seconds, options) => {
        if (!Number.isFinite(seconds)) return
        const value = total > 0 ? Math.max(0, Math.min(total, seconds)) : Math.max(0, seconds)
        seekQueue.current.target = value
        seekQueue.current.want = value
        if (options?.commit !== false) { seekQueue.current.commit = true; setTime(value) }
        if (options?.play) seekQueue.current.play = true
        pumpSeek()
      }
      const scrub = () => {
        scrubRef.current = true
        const node = videoRef.current
        if (!node || node.paused) { resumeRef.current = false; return false }
        try { node.pause() } catch {}
        resumeRef.current = true
        return true
      }
      const resume = () => {
        scrubRef.current = false
        if (!resumeRef.current) return
        resumeRef.current = false
        if (seekQueue.current.play) return
        const node = videoRef.current
        if (node && node.paused) startPlay()
      }
      const follow = event => {
        if (scrubRef.current) return
        const queue = seekQueue.current
        const node = event.currentTarget
        if (queue.inflight || queue.writing != null || queue.target != null || queue.play || queue.recover || node.seeking) return
        const current = Number.isFinite(node.currentTime) ? node.currentTime : 0
        if (trimmed && !node.paused && (current >= to - 0.03 || current < from - 0.2)) { seek(from); return }
        setTime(current)
      }
      const ended = () => {
        if (!trimmed) return
        seek(from, { commit: true, play: true })
      }

      const after = compare === 'after'
      const previewUrl = url => typeof url === 'string' ? url.replace('kind=source', 'kind=proxy') : url
      const src = after && output ? output.mediaUrl : previewUrl(source?.mediaUrl)
      const filmUrl = typeof source?.mediaUrl === 'string' ? source.mediaUrl.replace('kind=source', 'kind=filmstrip') : null
      const [film, setFilm] = useState(null)
      useEffect(() => {
        setFilm(null)
        if (!filmUrl) return
        let cancelled = false
        let attempt = 0
        let timer = 0
        const load = () => {
          const probe = new Image()
          probe.onload = () => { if (!cancelled) setFilm(`${filmUrl}&v=${attempt}`) }
          probe.onerror = () => {
            if (cancelled || attempt >= 2) return
            attempt += 1
            timer = setTimeout(load, 1200 * attempt)
          }
          probe.src = `${filmUrl}&v=${attempt}`
        }
        load()
        return () => { cancelled = true; clearTimeout(timer) }
      }, [filmUrl])
      /**
       * The dsh-app protocol serves correct ranges but Chromium will not issue
       * a second range request after a seek, so `currentTime` silently snaps
       * back to zero for these videos. Fetch the bytes once and hand the media
       * element a blob URL, which seeks in memory and keeps the queue above
       * usable. Very large renders cost their size in memory; the cache keeps
       * only the two most recent previews and revokes the rest.
       */
      useEffect(() => {
        const media = mediaRef.current
        if (!src) { setPlaySrc(null); setMediaLoading(false); return }
        media.ready = false
        const cached = media.cache.get(src)
        if (cached) { setPlaySrc(cached); setMediaLoading(false); return }
        let cancelled = false
        const controller = new AbortController()
        setPlaySrc(null)
        setMediaLoading(true)
        const load = async () => {
          let loaded = null
          try {
            const response = await fetch(src, { credentials: 'same-origin', signal: controller.signal })
            if (cancelled || controller.signal.aborted) return
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const blob = await response.blob()
            if (cancelled || controller.signal.aborted) return
            if (blob.size > 0 && typeof URL.createObjectURL === 'function') {
              loaded = URL.createObjectURL(blob)
              const cache = media.cache
              cache.delete(src)
              cache.set(src, loaded)
              while (cache.size > 2) {
                const oldest = cache.keys().next().value
                if (oldest === src) break
                URL.revokeObjectURL(cache.get(oldest))
                cache.delete(oldest)
              }
            }
          } catch (failure) {
            if (cancelled || failure?.name === 'AbortError') return
          }
          if (cancelled) { if (loaded) URL.revokeObjectURL(loaded); return }
          setPlaySrc(loaded || src)
          setMediaLoading(false)
        }
        void load()
        return () => { cancelled = true; controller.abort() }
      }, [src])
      useEffect(() => {
        const queue = seekQueue.current
        mediaRef.current.ready = false
        queue.target = null
        queue.want = null
        queue.writing = null
        queue.inflight = false
        queue.attempts = 0
        queue.retries = 0
        queue.recover = false
        queue.recoverTarget = null
        queue.commit = false
        queue.play = false
        queue.lastAt = 0
        if (queue.watchdog) { clearTimeout(queue.watchdog); queue.watchdog = 0 }
        if (queue.gapTimer) { clearTimeout(queue.gapTimer); queue.gapTimer = 0 }
        if (queue.recoverTimer) { clearTimeout(queue.recoverTimer); queue.recoverTimer = 0 }
        setTime(0)
      }, [src])
      useEffect(() => () => {
        const queue = seekQueue.current
        if (queue.watchdog) clearTimeout(queue.watchdog)
        if (queue.gapTimer) clearTimeout(queue.gapTimer)
        if (queue.recoverTimer) clearTimeout(queue.recoverTimer)
        const media = mediaRef.current
        for (const url of media.cache.values()) URL.revokeObjectURL(url)
        media.cache.clear()
      }, [])
      const sweep = after && !output && chosen.includes('sweep') && !problems['sweep.period']
      const sweepStyle = sweep ? {
        animationDuration: `${clampNumber(fx.values.sweep.period, EFFECT_SPEC.sweep[0])}s`,
        opacity: clampNumber(fx.values.sweep.intensity, EFFECT_SPEC.sweep[1]),
        filter: `sepia(${clampNumber(fx.values.sweep.warmth, EFFECT_SPEC.sweep[3])}) saturate(${1 + clampNumber(fx.values.sweep.warmth, EFFECT_SPEC.sweep[3])})`
      } : null
      const firstProblem = Object.values(problems)[0]
      const targets = targetsOf(project)
      const limit = targets.includes('youtube') ? 180 : targets.includes('tiktok') ? 600 : null
      const outLength = Math.max(0, (trimmed ? span : total) - removed)
      const frame = h('section', { className: 'vw-frame', 'aria-label': t('aspect.label') },
        h('div', { className: 'vw-fx-head' },
          h('b', null, t('aspect.label'), aspectDirty || fitDirty ? h('i', { className: 'vw-chg', role: 'img', 'aria-label': t('planChanged') }) : null),
          aspect !== 'source' ? h('span', { className: 'vw-num' }, aspect) : null),
        h(Seg, {
          label: t('aspect.label'), value: aspect, onChange: setAspect,
          options: [['source', t('aspect.source')], ['9:16', t('aspect.vertical')], ['16:9', t('aspect.horizontal')]]
        }),
        aspect !== 'source' ? h('div', { className: 'vw-frame-fit' },
          h('span', null, t('aspect.fit')),
          h(Seg, { label: t('aspect.fit'), value: fit, onChange: setFit, options: [['pad', t('aspect.pad')], ['crop', t('aspect.crop')]] })) : null,
        project ? h('ul', { className: 'vw-frame-notes' },
          limit && outLength > limit ? h('li', { className: 'vw-bad', 'data-warn': 'length' }, t('aspect.tooLong', { length: timecode(outLength), limit: t('minutes', { n: limit / 60 }) })) : null,
          h('li', { className: 'vw-frame-project' }, t('aspect.project', { title: project.title || '' }))) : null)

      const planMeta = item => [effectList(t, item.effects).join(' + ') || t('recut.none'), item.aspect && item.aspect !== 'source' ? item.aspect : t('aspect.source')].join(' · ')
      const planRail = plansOn ? h('section', { className: 'vw-plans', 'aria-label': t('planLabel') },
        h('div', { className: 'vw-fx-head' },
          h('b', null, t('planLabel')),
          dirty ? h('span', { className: 'vw-plan-dirty', role: 'status' }, t('planDirty')) : h('span', { className: 'vw-num' }, String(sourcePlans.length))),
        sourcePlans.length ? h('ul', { className: 'vw-plan-list' }, sourcePlans.map(item => {
          const current = item.id === planId
          const status = current && dirty ? 'dirty' : item.lastRenderId ? 'rendered' : 'draft'
          return h('li', { key: item.id, 'data-plan': item.id },
            h('button', {
              type: 'button', className: 'vw-plan-row', 'data-plan': item.id, 'data-active': current ? 'true' : 'false', 'data-status': status,
              'aria-pressed': current ? 'true' : 'false', onClick: () => { if (!busy) { setPlanId(item.id); setPlanError(null) } }
            },
              h('i', { className: 'vw-plan-dot', 'data-status': status, 'aria-hidden': 'true' }),
              h('span', { className: 'vw-plan-name', title: item.name || '' }, item.name || t('planUntitled')),
              h('span', { className: 'vw-plan-meta' }, planMeta(item)),
              h('em', { className: 'vw-plan-state' }, t(status === 'rendered' ? 'planRendered' : status === 'dirty' ? 'planDirty' : 'planDraft'))))
        })) : h('p', { className: 'vw-plan-empty' }, t('planEmpty')),
        renaming && plan ? h('form', {
          className: 'vw-plan-rename',
          onSubmit: event => { event.preventDefault(); void renamePlan(nameDraft) }
        },
          h('input', {
            autoFocus: true, value: nameDraft, maxLength: 60, 'aria-label': t('planRename'), placeholder: t('planNamePlaceholder'),
            onChange: event => setNameDraft(event.target.value),
            onBlur: event => { if (!event.currentTarget.form?.contains(event.relatedTarget)) void renamePlan(nameDraft) },
            onKeyDown: event => { if (event.key === 'Escape') { event.stopPropagation(); setRenaming(false) } }
          }),
          h('button', { type: 'submit', className: 'vw-icon', 'aria-label': t('save'), title: t('save') }, h(Icon, { name: 'check', size: 12 })))
          : h('div', { className: 'vw-plan-tools' },
            h('button', { type: 'button', className: 'vw-plan-new', disabled: busy, onClick: () => { void createPlan() } },
              h(Icon, { name: 'plus', size: 12 }), t('planNew')),
            plan ? h('span', { className: 'vw-plan-acts' },
              h('button', { type: 'button', className: 'vw-icon', 'aria-label': t('planRename'), title: t('planRename'), onClick: () => { setNameDraft(plan.name || ''); setRenaming(true) } }, h(Icon, { name: 'doc', size: 12 })),
              h('button', { type: 'button', className: 'vw-icon', 'aria-label': t('planDuplicate'), title: t('planDuplicate'), onClick: () => { void duplicatePlan() } }, h(Icon, { name: 'copy', size: 12 })),
              h('button', { type: 'button', className: 'vw-icon', 'aria-label': t('planDelete'), title: t('planDelete'), onClick: () => { void deletePlan() } }, h(Icon, { name: 'trash', size: 12 }))) : null)) : null

      const list = h('aside', { className: 'vw-studio-side', 'aria-label': t('libSources') },
        h('div', { className: 'vw-rail-head' }, h('span', { className: 'vw-rail-label' }, t('libSources')), h('span', { className: 'vw-num vw-rail-label' }, String(ready.length))),
        sources.map(item => {
          const usable = item.status === 'done' && item.exists !== false
          return h('button', {
            key: item.id, type: 'button', className: 'vw-src', 'data-source': item.id, 'data-status': item.status,
            'aria-pressed': source?.id === item.id ? 'true' : 'false', disabled: !usable, onClick: () => onSelect(item.id)
          },
          h(Thumb, { item }, usable && Number.isFinite(item.duration) ? h('span', { className: 'vw-mini' }, timecode(item.duration)) : null),
          h('span', { className: 'vw-src-info' },
            h('b', null, item.title || item.id),
            h('span', null, usable ? specText(t, item) || item.author || '' : isActive(item)
              ? (item.status === 'queued' ? t('statusQueued') : t('downloadingPct', { value: percent(item.progress) }))
              : item.status === 'done' ? t('sourceMissing') : t('needRetry'))))
        }))

      if (!source) {
        return h('div', { className: 'vw-studio vw-studio-empty' },
          sources.length ? list : null,
          h('div', { className: 'vw-empty' },
            h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'scissors', size: 22 })),
            h('h2', null, t('noSources')), h('p', null, t('noSourcesText')),
            h('button', { className: 'vw-primary', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard'))),
          queue.length ? h(Queue, { t, items: queue, records, project, onAction, onClear, onPackage }) : null)
      }

      return h('div', { className: 'vw-studio' },
        list,
        h('section', { className: 'vw-studio-main' },
          h('header', { className: 'vw-studio-title' },
            h('div', { className: 'vw-head-main' },
              h('h1', { title: source.title || '' }, source.title || fileName(source.file)),
              h('p', { className: 'vw-sub' },
                source.author ? `${source.author} · ` : null,
                h('span', { className: 'vw-num' },
                  total ? `${timecode(trimmed ? span : total)} → ${timecode(Math.max(0, (trimmed ? span : total) - removed))}` : '—'),
                ' · ', chosen.length ? chosen.map(type => effectLabel(t, type)).join(' + ') : t('recut.none')),
              targets.length ? h('p', { className: 'vw-sub vw-studio-target' },
                targets.map(id => h('span', { key: id, 'data-target': id }, t(`aspect.target.${id}`)))) : null)),
          h('div', { className: 'vw-preview', 'data-compare': compare },
            src ? h('video', {
              ref: videoRef, src: playSrc || undefined, controls: true, playsInline: true, preload: 'auto', poster: source.pic || undefined, 'aria-label': source.title || source.id,
              onLoadedMetadata: event => {
                const node = event.currentTarget
                mediaRef.current.ready = true
                if (Number.isFinite(node.duration)) setMediaDuration(node.duration)
                const queue = seekQueue.current
                if (queue.recover) {
                  const target = queue.recoverTarget
                  if (!Number.isFinite(target)) { finishRecover(); return }
                  queue.inflight = true
                  queue.writing = target
                  queue.attempts += 1
                  try { node.currentTime = target } catch { finishRecover(); return }
                  armWatchdog()
                  return
                }
                const want = queue.want
                if (want != null && Math.abs((Number.isFinite(node.currentTime) ? node.currentTime : 0) - want) > 0.002) {
                  queue.target = want
                  queue.commit = true
                  queue.inflight = false
                  queue.writing = null
                }
                pumpSeek()
              },
              onSeeked: settleSeek,
              onTimeUpdate: follow,
              onEnded: ended
            }) : source.pic ? h('img', { src: source.pic, alt: '', referrerPolicy: 'no-referrer' }) : h('span', { className: 'vw-cover-fallback' }),
            mediaLoading ? h('i', { className: 'vw-buffer', 'aria-hidden': 'true' }) : null,
            sweep ? h('i', { className: 'vw-sweep', style: sweepStyle, 'aria-hidden': 'true' }) : null,
            h('span', { className: 'vw-stamp' }, h('span', null, after ? t(output ? 'stampRender' : 'stampPreview') : t('compareBefore'))),
            h('div', { className: 'vw-compare', role: 'group', 'aria-label': t('compare') },
              ['before', 'after'].map(id => h('button', { key: id, type: 'button', 'aria-pressed': compare === id ? 'true' : 'false', onClick: () => setCompare(id) },
                t(id === 'before' ? 'compareBefore' : 'compareAfter'))))),
          h(Timeline, {
            t, total, cuts, silences: silenceCuts(silences, 0), analysis: analysisKey ? (analysis.key === analysisKey ? analysis : { status: 'loading' }) : analysis,
            jump: jumpOn, clean: cleanOn, time, trim: { in: from, out: to }, film, changed: trimDirty, onSeek: seek,
            onTrim: next => setTrim({ in: next.in, out: next.out }), onScrub: playing => playing ? scrub() : resume()
          })),
        h('aside', { className: 'vw-studio-fx' },
          planRail,
          frame,
          h('div', { className: 'vw-fx-head' }, h('b', null, t('recutEffects')), h('span', { className: 'vw-num' }, `${chosen.length}/${EFFECT_ORDER.length}`)),
          h('div', { role: 'group', 'aria-label': t('recutEffects') },
            EFFECT_ORDER.map(type => h(FxCard, { key: type, t, type, fx, problems, changed: changedFx.has(type), changedParams, onToggle: toggle, onValue: update, onSettle: settle }))),
          h('div', { className: 'vw-fx-summary' },
            h('b', null, chosen.length ? t('recut.summary', { effects: chosen.map(type => effectLabel(t, type)).join(' · ') }) : t('recut.none'))),
          error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('error.RENDER_FAILED'))) : null,
          planError ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, planError, t('planFailed'))) : null,
          plansOn
            ? h('button', {
              type: 'button', className: 'vw-primary vw-start', 'data-action': 'render-plan', disabled: !canRenderPlan || invalid || busy,
              onClick: () => { void renderPlan() }
            }, h(Icon, { name: 'scissors', size: 14 }), t(planAction))
            : h('button', { type: 'button', className: 'vw-primary vw-start', disabled: !chosen.length || invalid || busy, onClick: submit },
              h(Icon, { name: 'scissors', size: 14 }), t('recutStart')),
          firstProblem ? h('p', { className: 'vw-start-note vw-bad' }, `${t(`param.${firstProblem.field.key}`)} · ${paramProblemText(t, firstProblem.problem, firstProblem.field)}`)
            : !plansOn && !chosen.length ? h('p', { className: 'vw-start-note vw-start-hint' }, t('recut.pickEffect')) : null),
        h(Queue, { t, items: queue, records, project, onAction, onClear, onPackage }))
    }

    function ProjectBar({ t, project, stage, onNext, onSwitch, onNew, onClear }) {
      const [menu, setMenu] = useState(false)
      if (!project) {
        return h('div', { className: 'vw-projbar vw-projbar-idle', role: 'region', 'aria-label': t('proj.bar'), 'data-dsh-no-drag': '' },
          h('button', { type: 'button', className: 'vw-chip-btn', 'data-action': 'switch', onClick: onSwitch }, h(Icon, { name: 'grid', size: 13 }), t('proj.pick')),
          h('button', { type: 'button', className: 'vw-chip-btn', 'data-action': 'new', onClick: onNew }, h(Icon, { name: 'plus', size: 13 }), t('proj.new')))
      }
      const at = STAGES.indexOf(stage)
      return h('div', { className: 'vw-projbar', role: 'region', 'aria-label': t('proj.bar'), 'data-project': project.id, 'data-stage': stage, 'data-dsh-no-drag': '' },
        h('button', { type: 'button', className: 'vw-projbar-pick', 'data-action': 'switch', onClick: onSwitch, 'aria-label': t('proj.switch'), title: t('proj.switch') },
          h('b', { className: 'vw-projbar-title' }, project.title || '')),
        targetsOf(project).map(id => h('span', { key: id, className: 'vw-target', 'data-target': id }, TARGET_NAMES[id])),
        h('ol', { className: 'vw-steps', 'aria-label': t('proj.steps') }, STAGES.map((id, index) => {
          const state = index < at ? 'done' : index === at ? 'now' : 'todo'
          return h('li', { key: id, 'data-stage': id, 'data-state': state, title: `${t(`proj.stage.${id}`)} · ${t(`proj.step.${state}`)}` },
            index ? h('i', { className: 'vw-step-line', 'aria-hidden': 'true' }) : null,
            h('span', { className: 'vw-step-mark', 'aria-hidden': 'true' }, state === 'done' ? '✓' : state === 'now' ? '●' : '○'))
        })),
        h('span', { className: 'vw-projbar-now' }, t(`proj.stage.${stage}`)),
        h('button', { type: 'button', className: 'vw-primary vw-projbar-next', 'data-action': 'next', onClick: onNext }, t(`proj.next.${stage}`)),
        h('span', { className: 'vw-projbar-more' },
          h('button', {
            type: 'button', className: 'vw-icon', 'data-action': 'more', 'aria-expanded': menu ? 'true' : 'false',
            'aria-label': t('proj.more'), title: t('proj.more'), onClick: () => setMenu(open => !open)
          }, h(Icon, { name: 'dots', size: 14 })),
          menu ? h('div', { className: 'vw-menu', role: 'menu' },
            h('button', { type: 'button', role: 'menuitem', 'data-action': 'new', onClick: () => { setMenu(false); onNew() } }, h(Icon, { name: 'plus', size: 13 }), t('proj.new')),
            h('button', { type: 'button', role: 'menuitem', 'data-action': 'clear', onClick: () => { setMenu(false); onClear() } }, h(Icon, { name: 'close', size: 13 }), t('proj.clear'))) : null))
    }

    function PublishView({ t, data, onOpenPack, onTopics, onBoard }) {
      const published = projectsOfStage(data, 'published')
      const ready = projectsOfStage(data, 'package')
      const cutting = projectsOfStage(data, 'clip')
      const open = [...ready, ...cutting]
      if (!published.length && !open.length) {
        return h('div', { className: 'vw-empty vw-pub-empty' },
          h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'send', size: 22 })),
          h('h2', null, t('pubEmptyTitle')),
          h('p', null, t('pubEmptyText')),
          h('div', { className: 'vw-empty-actions' },
            h('button', { type: 'button', className: 'vw-primary', onClick: onTopics }, h(Icon, { name: 'spark', size: 14 }), t('pubPick')),
            h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard'))))
      }
      const row = item => h('li', { key: item.id, 'data-stage': projectStage(item, data) },
        h('button', { type: 'button', className: 'vw-pub-row', onClick: () => onOpenPack(item.id) },
          h('b', null, item.title || ''),
          targetsOf(item).map(id => h('span', { key: id, className: 'vw-target', 'data-target': id }, TARGET_NAMES[id])),
          h('span', { className: 'vw-grow' }),
          h('span', { className: 'vw-note' }, t(projectStage(item, data) === 'clip' ? 'pubCutting' : item.publish ? 'pack.open' : 'pack.generate')),
          h(Icon, { name: 'chevron', size: 14 })))
      return h('div', { className: 'vw-pub' },
        h('header', { className: 'vw-pub-head' },
          h('div', { className: 'vw-head-main' },
            h('h1', null, t('tab.publish')),
            h('p', { className: 'vw-sub' }, t('pubSub'))),
          h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onTopics }, h(Icon, { name: 'plus', size: 14 }), t('pubAgain'))),
        open.length ? h('section', { className: 'vw-pub-sec' },
          h('h2', null, t('pubReadyBody'), h('em', null, String(open.length))),
          h('ul', { className: 'vw-pub-list' }, open.map(row))) : null,
        published.length ? h('section', { className: 'vw-pub-sec' },
          h('h2', null, t('pubDoneBody'), h('em', null, String(published.length))),
          h('ul', { className: 'vw-pub-list' }, published.map(row))) : null,
        !published.length ? h('p', { className: 'vw-note' }, t('pubDoneEmpty')) : null)
    }

    function ProjectDialog({ t, initial, onSubmit, onClose }) {
      const [title, setTitle] = useState(initial?.title || '')
      const [targets, setTargets] = useState(['tiktok'])
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const titleRef = useRef(null)
      const clean = title.trim()
      const problem = !clean ? 'proj.needTitle' : !targets.length ? 'proj.needTarget' : null
      const toggle = id => setTargets(current => current.includes(id) ? current.filter(item => item !== id) : TARGETS.filter(item => item === id || current.includes(item)))
      const submit = async event => {
        event?.preventDefault()
        if (problem || busy) return
        setBusy(true)
        setError(null)
        try { await onSubmit({ title: clean.slice(0, 60), targets }) } catch (failure) {
          setError(failure?.code || 'UNAVAILABLE')
          setBusy(false)
        }
      }
      return h(Dialog, { title: t('proj.createTitle'), closeLabel: t('close'), onClose, initialFocus: titleRef },
        h('form', { className: 'vw-form vw-proj-form', onSubmit: submit },
          initial?.topic?.title ? h('p', { className: 'vw-note' }, t('proj.topicFrom', { title: initial.topic.title })) : null,
          h(Field, { label: t('proj.titleLabel') },
            h('input', { ref: titleRef, name: 'title', value: title, maxLength: 60, placeholder: t('proj.titlePlaceholder'), onChange: event => setTitle(event.target.value) })),
          h('div', { className: 'vw-field', role: 'group', 'aria-label': t('proj.targets') },
            h('span', null, t('proj.targets')),
            h('div', { className: 'vw-target-picks' }, TARGETS.map(id => h('label', { key: id, className: 'vw-target-pick', 'data-target': id },
              h('input', { type: 'checkbox', name: `target-${id}`, checked: targets.includes(id), onChange: () => toggle(id) }),
              h('span', null, TARGET_NAMES[id]))))),
          h('p', { className: 'vw-note' }, t('proj.watchHint')),
          error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('proj.failed'))) : null,
          h('footer', null,
            problem ? h('span', { className: 'vw-note vw-bad', 'data-reason': problem }, t(problem)) : null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
            h('button', { type: 'submit', className: 'vw-primary', disabled: Boolean(problem) || busy }, t(busy ? 'proj.creating' : 'proj.create')))))
    }

    function ProjectPicker({ t, projects, activeId, attachCount, data, onPick, onNew, onDelete, onClose }) {
      const sorted = projects.slice().sort((left, right) => (right.updatedAt || right.createdAt || 0) - (left.updatedAt || left.createdAt || 0))
      return h(Dialog, { title: t('proj.pickerTitle'), closeLabel: t('close'), onClose },
        h('div', { className: 'vw-form vw-proj-picker' },
          attachCount ? h('p', { className: 'vw-note' }, t('proj.pickerAttach', { count: attachCount })) : null,
          sorted.length ? h('ul', { className: 'vw-proj-list' }, sorted.map(project => {
            const current = project.id === activeId
            const meta = [
              targetsOf(project).map(id => TARGET_NAMES[id]).join(' / '),
              t(`proj.stage.${projectStage(project, data)}`),
              t('proj.counts', { downloads: idList(project.downloadIds).length, renders: idList(project.renderIds).length })
            ].filter(Boolean).join(' · ')
            return h('li', { key: project.id, 'data-project': project.id },
              h('button', { type: 'button', className: 'vw-proj-pick', 'aria-current': current ? 'true' : undefined, onClick: () => onPick(project.id) },
                h('b', null, project.title || project.id), h('span', null, meta)),
              current ? h('em', { className: 'vw-badge' }, t('proj.current')) : null,
              h('button', { type: 'button', className: 'vw-icon', 'data-action': 'delete', 'aria-label': `${t('proj.delete')} · ${project.title || ''}`, title: t('proj.delete'), onClick: () => onDelete(project) },
                h(Icon, { name: 'trash', size: 14 })))
          })) : h('p', { className: 'vw-note vw-proj-empty' }, t('proj.pickerEmpty')),
          h('footer', null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
            h('button', { type: 'button', className: 'vw-primary', 'data-action': 'new', onClick: onNew }, h(Icon, { name: 'plus', size: 13 }), t('proj.pickerNew')))))
    }

    function PackSection({ title, extra, children, name }) {
      return h('section', { className: 'vw-pack-sec', 'data-section': name },
        h('h3', null, h('span', null, title), extra || null),
        children)
    }

    function PackageSheet({ t, project, render, rendering, notify, onClose, onGenerate, onCover, onTransform, onPublish, onExport, onCopy, onCopyPath, onStudio, inline }) {
      const ref = useRef(null)
      useTrap(ref)
      const publish = project.publish && typeof project.publish === 'object' ? project.publish : null
      const targets = targetsOf(project)
      const savedTransform = String(publish?.transform || '')
      const savedYoutube = publish?.links?.youtube || ''
      const savedTiktok = publish?.links?.tiktok || ''
      const [pending, setPending] = useState(null)
      const savedCover = Number.isFinite(Number(publish?.coverAt)) && publish?.coverAt !== null ? Number(publish.coverAt) : null
      const [coverAt, setCoverAt] = useState(null)
      const [picked, setPicked] = useState(savedCover)
      const [frames, setFrames] = useState({})
      const [transform, setTransform] = useState(savedTransform)
      const [transformError, setTransformError] = useState(false)
      const [links, setLinks] = useState({ youtube: savedYoutube, tiktok: savedTiktok })
      const [linkErrors, setLinkErrors] = useState({})
      const [exported, setExported] = useState(null)
      const [exportError, setExportError] = useState(null)
      const [pathCopied, setPathCopied] = useState(false)
      useEffect(() => { setTransform(savedTransform) }, [savedTransform])
      useEffect(() => { if (savedCover !== null) setPicked(savedCover) }, [savedCover])
      useEffect(() => { setLinks(current => ({ youtube: savedYoutube || current.youtube, tiktok: savedTiktok || current.tiktok })) }, [savedYoutube, savedTiktok])
      const run = async (key, work) => {
        setPending(key)
        try { return await work() } finally { setPending(current => current === key ? null : current) }
      }
      const generating = pending === 'generate'
      const generate = () => run('generate', onGenerate)
      const pickCover = async at => {
        setCoverAt(at)
        setPicked(at)
        try {
          const url = await onCover(at)
          if (url) setFrames(current => ({ ...current, [at]: url }))
          else setPicked(savedCover)
        } finally { setCoverAt(current => current === at ? null : current) }
      }
      const saveTransform = () => {
        const text = transform.trim()
        if (!text) { setTransformError(true); return }
        setTransformError(false)
        if (text === savedTransform.trim()) { notify(t('pack.transformSame')); return }
        void run('transform', () => onTransform(text))
      }
      const saveLink = platform => {
        const value = String(links[platform] || '').trim()
        const problem = !value ? t('pack.linkEmpty') : !linkAllowed(platform, value) ? t('pack.linkInvalid', { platform: TARGET_NAMES[platform] }) : null
        setLinkErrors(current => ({ ...current, [platform]: problem }))
        if (problem) return
        void run(`link:${platform}`, () => onPublish(platform, value))
      }
      const exporting = pending === 'export'
      const startExport = () => {
        setExported(null)
        setExportError(null)
        setPathCopied(false)
        void run('export', async () => {
          try {
            const reply = await onExport()
            setExported({
              dir: typeof reply?.dir === 'string' ? reply.dir : '',
              warnings: Array.isArray(reply?.warnings) ? reply.warnings.filter(warning => typeof warning === 'string' && warning) : []
            })
          } catch (error) {
            setExportError(error?.code || 'EXPORT_UNAVAILABLE')
          }
        })
      }
      const copyPath = async () => {
        if (!exported?.dir) return
        await onCopyPath(exported.dir)
        setPathCopied(true)
      }
      const copyButton = (text, name) => text ? h('button', {
        type: 'button', className: 'vw-pack-copy', 'data-action': 'copy', onClick: () => onCopy(text), 'aria-label': t('pack.copyLabel', { name }), title: t('pack.copyLabel', { name })
      }, h(Icon, { name: 'copy', size: 12 }), t('pack.copy')) : null
      const tagLine = list => (Array.isArray(list) ? list : []).map(tag => String(tag).replace(/^#+/, '').trim()).filter(Boolean)
      const head = h('header', { className: 'vw-pack-head' },
        h('div', { className: 'vw-pack-headline' },
          h('span', { className: 'vw-pack-kicker' }, t('pack.title')),
          h('h2', { title: project.title || '' }, project.title || ''),
          render ? h('p', { className: 'vw-note' }, t('pack.render', { title: render.title || fileName(render.output || render.file) || render.id }),
            aspectOf(render) ? h('em', { className: 'vw-aspect-tag' }, aspectOf(render)) : null) : null),
        h('button', { type: 'button', className: 'vw-icon', onClick: onClose, 'aria-label': t('close'), title: t('close') }, h(Icon, { name: 'close', size: 16 })))
      const renderReason = !render ? h('p', { className: 'vw-note vw-pack-reason', 'data-reason': 'render' }, t(rendering ? 'pack.renderRunning' : 'pack.needRender')) : null
      const generateButton = (label, primary) => h('button', {
        type: 'button', className: primary ? 'vw-primary' : 'vw-ghost vw-outline', 'data-action': 'generate',
        disabled: !render || generating, 'aria-busy': generating ? 'true' : undefined, onClick: generate
      }, h(Icon, { name: generating ? 'refresh' : 'spark', size: 13 }), generating ? t('pack.generating') : label)

      if (!publish) {
        return h(React.Fragment, null,
          h('div', { className: 'vw-pack-scrim', onMouseDown: onClose, 'aria-hidden': 'true' }),
          h('aside', { className: 'vw-pack', ref, tabIndex: -1, role: 'dialog', 'aria-modal': 'true', 'aria-label': `${t('pack.title')} · ${project.title || ''}`, 'data-dsh-no-drag': '' },
            head,
            h('div', { className: 'vw-pack-body' },
              h('div', { className: 'vw-pack-empty' },
                h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'doc', size: 22 })),
                h('p', null, t('pack.empty')),
                generateButton(t('pack.generate'), true),
                renderReason,
                !render && !rendering ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onStudio }, h(Icon, { name: 'scissors', size: 13 }), t('openStudio')) : null))))
      }

      const checks = publish.checks && typeof publish.checks === 'object' ? publish.checks : {}
      const passed = CHECK_KEYS.filter(key => checks[key] === true).length
      const moments = coverMoments(render?.duration)
      const savedAt = picked ?? savedCover
      const tiles = savedAt !== null && project.coverUrl && !moments.some(at => Math.abs(at - savedAt) < 0.01) ? [savedAt, ...moments] : moments
      const sources = Array.isArray(publish.sources) ? publish.sources.filter(item => item && typeof item === 'object') : []
      const transformSaved = Boolean(savedTransform.trim())
      return h(React.Fragment, null,
        inline ? null : h('div', { className: 'vw-pack-scrim', onMouseDown: onClose, 'aria-hidden': 'true' }),
        h('aside', {
          className: `vw-pack${inline ? ' vw-pack-inline' : ''}`, ref, tabIndex: -1,
          role: inline ? 'region' : 'dialog', 'aria-modal': inline ? undefined : 'true',
          'aria-label': `${t('pack.title')} · ${project.title || ''}`, 'data-dsh-no-drag': ''
        },
          head,
          h('div', { className: 'vw-pack-body' },
            h(PackSection, { name: 'titles', title: t('pack.titles') },
              h('div', { className: 'vw-pack-lines' }, [['youtube', publish.ytTitle], ['tiktok', publish.tkTitle]].map(([id, text]) => h('div', { key: id, className: 'vw-pack-line', 'data-platform': id },
                h('span', { className: 'vw-target', 'data-target': id, 'data-on': targets.includes(id) ? 'true' : 'false' }, TARGET_NAMES[id]),
                h('p', null, text || '—'),
                copyButton(text, `${TARGET_NAMES[id]} ${t('pack.titles')}`))))),
            h(PackSection, { name: 'description', title: t('pack.description'), extra: copyButton(publish.description, t('pack.description')) },
              h('p', { className: 'vw-pack-desc' }, publish.description || '—')),
            h(PackSection, { name: 'tags', title: t('pack.tags') },
              h('div', { className: 'vw-pack-lines' }, [['youtube', tagLine(publish.tagsYt)], ['tiktok', tagLine(publish.tagsTk)]].map(([id, tags]) => h('div', { key: id, className: 'vw-pack-line', 'data-platform': id },
                h('span', { className: 'vw-target', 'data-target': id, 'data-on': targets.includes(id) ? 'true' : 'false' }, TARGET_NAMES[id]),
                h('p', { className: 'vw-pack-tags' }, tags.length ? tags.map(tag => h('span', { key: tag }, `#${tag}`)) : '—'),
                copyButton(tags.map(tag => `#${tag}`).join(' '), `${TARGET_NAMES[id]} ${t('pack.tags')}`))))),
            h(PackSection, { name: 'cover', title: t('pack.cover') },
              h('p', { className: 'vw-note' }, t('pack.coverHint')),
              tiles.length ? h('div', { className: 'vw-pack-covers' }, tiles.map(at => {
                const current = savedAt !== null && Math.abs(savedAt - at) < 0.01
                const url = frames[at] || (current ? project.coverUrl : null)
                return h('button', {
                  key: at, type: 'button', className: 'vw-pack-cover', 'data-at': String(at), 'aria-pressed': current ? 'true' : 'false',
                  'aria-busy': coverAt === at ? 'true' : undefined, onClick: () => { void pickCover(at) },
                  'aria-label': `${t('pack.coverAt', { time: timecode(at) })}${current ? ` · ${t('pack.coverCurrent')}` : ''}`
                },
                url ? h('img', { src: url, alt: '' }) : h('span', { className: 'vw-cover-fallback' }, h(Icon, { name: coverAt === at ? 'refresh' : 'film', size: 16 })),
                current ? h('span', { className: 'vw-type' }, t('pack.coverCurrent')) : null,
                h('span', { className: 'vw-mini' }, timecode(at)))
              })) : h('p', { className: 'vw-note vw-pack-reason' }, t('pack.coverNoDuration'))),
            h(PackSection, { name: 'sources', title: t('pack.sources') },
              sources.length ? h('ul', { className: 'vw-pack-sources' }, sources.map((item, index) => h('li', { key: item.url || index },
                /^https:\/\//i.test(String(item.url || ''))
                  ? h('a', { href: item.url, target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'external', size: 12 }), item.title || item.url)
                  : h('b', null, item.title || '—'),
                h('span', null, [item.author, item.license].filter(Boolean).join(' · '))))) : h('p', { className: 'vw-note' }, t('pack.sourcesEmpty'))),
            h(PackSection, { name: 'transform', title: t('pack.transform') },
              h('div', { className: 'vw-pack-form' },
                h('textarea', {
                  value: transform, maxLength: 300, rows: 3, placeholder: t('pack.transformPlaceholder'), 'aria-label': t('pack.transform'),
                  'aria-invalid': transformError ? 'true' : undefined, onChange: event => { setTransform(event.target.value); setTransformError(false) }
                }),
                h('div', { className: 'vw-pack-row' },
                  h('span', { className: `vw-note${transformError || !transformSaved ? ' vw-bad' : ''}` }, transformSaved && !transformError ? '' : t('pack.transformRequired')),
                  h('span', { className: 'vw-grow' }),
                  h('button', { type: 'button', className: 'vw-primary', 'data-action': 'transform', disabled: pending === 'transform', 'aria-busy': pending === 'transform' ? 'true' : undefined, onClick: saveTransform }, t(pending === 'transform' ? 'pack.saving' : 'save'))))),
            h(PackSection, { name: 'checks', title: t('pack.checks'), extra: h('em', { className: 'vw-pack-score' }, t('pack.checksPassed', { passed, total: CHECK_KEYS.length })) },
              h('ul', { className: 'vw-pack-checks' }, CHECK_KEYS.map(key => {
                const ok = checks[key] === true
                return h('li', { key, 'data-check': key, 'data-ok': ok ? 'true' : 'false' },
                  h('i', { 'aria-hidden': 'true' }, ok ? '✓' : '!'),
                  h('span', null, h('b', null, t(`pack.check.${key}`)), ok ? null : h('small', null, t(`pack.fix.${key}`))))
              }))),
            h(PackSection, { name: 'links', title: t('pack.links') },
              transformSaved ? null : h('p', { className: 'vw-note vw-bad vw-pack-reason', 'data-reason': 'transform' }, t('pack.linkNeedTransform')),
              TARGETS.map(id => {
                const saved = id === 'youtube' ? savedYoutube : savedTiktok
                return h('div', { key: id, className: 'vw-pack-link', 'data-platform': id },
                  h('label', { className: 'vw-pack-row' },
                    h('span', { className: 'vw-target', 'data-target': id, 'data-on': targets.includes(id) ? 'true' : 'false' }, TARGET_NAMES[id]),
                    h('input', {
                      type: 'url', value: links[id] || '', placeholder: id === 'youtube' ? 'https://youtube.com/shorts/…' : 'https://www.tiktok.com/@…/video/…',
                      'aria-label': t('pack.linkLabel', { platform: TARGET_NAMES[id] }), 'aria-invalid': linkErrors[id] ? 'true' : undefined,
                      onChange: event => { const value = event.target.value; setLinks(current => ({ ...current, [id]: value })); setLinkErrors(current => ({ ...current, [id]: null })) }
                    })),
                  h('div', { className: 'vw-pack-row' },
                    linkErrors[id] ? h('span', { className: 'vw-note vw-bad', role: 'alert' }, linkErrors[id])
                      : saved ? h('a', { className: 'vw-pack-open', href: saved, target: '_blank', rel: 'noreferrer noopener' }, h(Icon, { name: 'external', size: 12 }), t('pack.linkOpen')) : null,
                    h('span', { className: 'vw-grow' }),
                    h('button', {
                      type: 'button', className: 'vw-ghost vw-outline', 'data-action': `link-${id}`,
                      disabled: !transformSaved || pending === `link:${id}`, 'aria-busy': pending === `link:${id}` ? 'true' : undefined, onClick: () => saveLink(id)
                    }, t(pending === `link:${id}` ? 'pack.saving' : 'save'))))
              }))),
            h('section', { className: 'vw-pack-sec vw-pack-export', 'data-section': 'export' },
              h('button', {
                type: 'button', className: 'vw-primary vw-pack-export-go', 'data-action': 'export',
                disabled: exporting, 'aria-busy': exporting ? 'true' : undefined, onClick: startExport
              }, h(Icon, { name: exporting ? 'refresh' : 'download', size: 13 }), exporting ? t('pack.exporting') : t('pack.export')),
              h('p', { className: 'vw-note vw-pack-export-hint' }, t('pack.exportHint')),
              exported ? h('div', { className: 'vw-pack-export-done' },
                h('div', { className: 'vw-pack-export-row' },
                  h('span', { className: 'vw-pack-export-label' }, t('pack.exportDone')),
                  h('code', { className: 'vw-pack-export-path', title: exported.dir }, exported.dir),
                  h('button', {
                    type: 'button', className: 'vw-pack-copy vw-pack-export-copy', 'data-action': 'copy-path',
                    disabled: !exported.dir, onClick: () => { void copyPath() }
                  }, h(Icon, { name: 'copy', size: 12 }), pathCopied ? t('pack.exportCopied') : t('pack.exportCopy'))),
                exported.warnings.length ? h('ul', { className: 'vw-pack-export-warnings' },
                  exported.warnings.map((warning, index) => h('li', { key: index }, warning))) : null) : null,
              exportError ? h('p', { className: 'vw-note vw-pack-export-error', role: 'alert' }, failureText(t, exportError, t('pack.exportFailed'))) : null),
          h('footer', { className: 'vw-pack-foot' },
            renderReason,
            h('span', { className: 'vw-grow' }),
            generateButton(t('pack.regenerate'), false))))
    }

    function Panel({ ctx, t }) {
      const { view, load, patch, busy, downloading, rendering } = useBoard()
      const data = view.data
      const rootRef = useRef(null)
      const rootWidth = useRootWidth(rootRef)
      const [tab, setTab] = useState('board')
      const viewRef = useRef(null)
      useEffect(() => { if (viewRef.current) viewRef.current.scrollTop = 0 }, [tab])
      const [watchId, setWatchId] = useState('')
      const [query, setQuery] = useState('')
      const [sort, setSort] = useState('heat')
      const [onlyFresh, setOnlyFresh] = useState(false)
      const [mode, setMode] = useState('videos')
      const [tagFilter, setTagFilter] = useState(() => new Map())
      const [creator, setCreator] = useState(null)
      const [accountsOpen, setAccountsOpen] = useState(false)
      const [selected, setSelected] = useState(() => new Set())
      const [editor, setEditor] = useState(null)
      const [settings, setSettings] = useState(false)
      const [sheet, setSheet] = useState(null)
      const [sheetPlay, setSheetPlay] = useState(false)
      const [sheetPref, setSheetPref] = useState(readSheetWidth)
      const [snapping, setSnapping] = useState(false)
      const [player, setPlayer] = useState(null)
      const [studioId, setStudioId] = useState(null)
      const [focusPlan, setFocusPlan] = useState(null)
      const [planPick, setPlanPick] = useState(null)
      const [planMaking, setPlanMaking] = useState(false)
      const [toast, setToast] = useState(null)
      const toastTimer = useRef(null)
      const notify = useCallback(message => {
        setToast(message)
        clearTimeout(toastTimer.current)
        toastTimer.current = setTimeout(() => setToast(null), 2600)
      }, [])
      useEffect(() => () => clearTimeout(toastTimer.current), [])
      const fail = useCallback((error, fallback) => notify(failureText(t, error?.code, fallback)), [t, notify])

      const downloads = data?.downloads || []
      const renders = rendersOf(data)
      const signature = [...downloads, ...renders].map(item => `${item.id}:${item.status}`).join(',')
      const library = useLibrary({ watching: tab !== 'board', signature })
      const lib = library.view.data && Array.isArray(library.view.data.items) ? library.view.data : libraryFromState(data)
      const libError = Boolean(library.view.error && !library.view.data)
      const media = useMemo(() => new Map(lib.items.filter(item => item.mediaUrl).map(item => [`${item.kind}:${item.id}`, item.mediaUrl])), [lib])
      const topics = useTopics({ enabled: tab === 'topics' })
      const [drafting, setDrafting] = useState(false)
      const [budget, setBudget] = useState(null)

      const watches = data?.state?.watches || []
      const activeWatch = watches.find(watch => watch.id === watchId) || null
      const projects = useMemo(() => projectList(data), [data])
      const activeProjectId = typeof data?.activeProject === 'string' ? data.activeProject : null
      const project = projects.find(item => item.id === activeProjectId) || null
      const stage = project ? projectStage(project, data) : null
      const projectWatch = project?.watchId && watches.some(watch => watch.id === project.watchId) ? project.watchId : ''
      const [projectDialog, setProjectDialog] = useState(null)
      const [picker, setPicker] = useState(null)
      const [packId, setPackId] = useState(null)
      const [attaching, setAttaching] = useState(false)
      useEffect(() => { if (project?.id) setWatchId(projectWatch) }, [project?.id, projectWatch])
      const base = useMemo(() => (data?.board || []).filter(video => {
        if (watchId && !(activeWatch?.lastRun?.matched || []).includes(video.bvid) && !(activeWatch?.lastRun?.fresh || []).includes(video.bvid)) return false
        if (onlyFresh && !(activeWatch ? activeWatch.lastRun?.fresh?.includes(video.bvid) : video.fresh)) return false
        if (creator && video.mid !== creator.mid) return false
        if (!query.trim()) return true
        const needle = query.trim().toLocaleLowerCase()
        return [video.title, video.author, ...(video.tags || [])].join('\n').toLocaleLowerCase().includes(needle)
      }), [data, watchId, activeWatch, onlyFresh, query, creator])
      const tagStats = useMemo(() => frequentTags(base), [base])
      const videos = useMemo(() => {
        const sorted = base.filter(video => tagsAllow(video, tagFilter))
        if (sort === 'play') sorted.sort((left, right) => right.play - left.play)
        else if (sort === 'new') sorted.sort((left, right) => right.pubdate - left.pubdate)
        else if (sort === 'ratio') sorted.sort((left, right) => (right.playFanRatio ?? -1) - (left.playFanRatio ?? -1))
        else if (sort === 'velocity') sorted.sort((left, right) => (right.velocity?.perHour ?? -1) - (left.velocity?.perHour ?? -1) || right.play - left.play)
        else sorted.sort((left, right) => (right.heat?.score ?? -1) - (left.heat?.score ?? -1) || right.play - left.play)
        return sorted
      }, [base, tagFilter, sort])
      const creators = useMemo(() => creatorRows(videos), [videos])
      const cycleTag = tag => setTagFilter(current => {
        const next = new Map(current)
        const state = next.get(tag)
        if (!state) next.set(tag, 'include')
        else if (state === 'include') next.set(tag, 'exclude')
        else next.delete(tag)
        return next
      })
      useEffect(() => { setTagFilter(new Map()); setCreator(null) }, [watchId])
      useEffect(() => { setSheetPlay(false) }, [sheet])
      useEffect(() => {
        setBudget(null)
        if (!activeWatch || busy) return undefined
        let alive = true
        request(`/budget?watchId=${encodeURIComponent(activeWatch.id)}`)
          .then(reply => { if (alive) setBudget(reply) })
          .catch(() => {})
        return () => { alive = false }
      }, [activeWatch, busy])

      const accountView = data?.accounts
      const accounts = accountView?.accounts || []
      const platforms = accountView?.platforms || [{ id: 'bilibili', supported: true }]
      const activeAccount = accounts.find(account => account.platform === 'bilibili' && account.active) || null
      const needsVerify = watches.some(watch => watch.lastAttempt?.error === 'BILIBILI_VERIFY' || watch.lastRun?.warnings?.includes('SEARCH_VERIFY'))
      const runners = data?.runner
      const runnerLabel = runners?.active
        ? t('runningWatch', { name: watches.find(watch => watch.id === runners.active.watchId)?.name || '', phase: runners.active.progress?.phase === 'fans' ? `${runners.active.progress.done}/${runners.active.progress.total}` : runners.active.progress?.phase || '' })
        : runners?.queued?.length ? t('queuedWatches', { count: runners.queued.length }) : null
      const scanProgress = runners?.active?.progress?.total ? percent((runners.active.progress.done / runners.active.progress.total) * 100) : null

      const narrow = rootWidth <= SHEET_NARROW
      const sheetMax = sheetMaxFor(rootWidth)
      const sheetWidth = narrow ? rootWidth : Math.min(sheetPref, sheetMax)
      const snapTimer = useRef(null)
      const resizeSheet = useCallback((value, persist, snap) => {
        const next = Math.round(Math.max(SHEET_MIN, Math.min(sheetMax, Number(value) || SHEET_DEFAULT)))
        setSheetPref(next)
        if (persist) storeSheetWidth(next)
        if (snap) {
          setSnapping(true)
          clearTimeout(snapTimer.current)
          snapTimer.current = setTimeout(() => setSnapping(false), 300)
        }
      }, [sheetMax])
      useEffect(() => () => clearTimeout(snapTimer.current), [])

      const modal = Boolean(editor || settings || accountsOpen || projectDialog || picker)
      const keys = useRef({})
      keys.current = { modal, player, sheetPlay, sheet, pack: packId, selected: selected.size }
      useEffect(() => {
        const onKey = event => {
          const now = keys.current
          if (event.key === 'Escape') {
            if (now.modal) return
            if (now.pack) { setPackId(null); return }
            if (now.player) { setPlayer(null); return }
            if (now.sheetPlay) { setSheetPlay(false); return }
            if (now.sheet) { setSheet(null); return }
            if (now.selected) setSelected(new Set())
            return
          }
          if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
          const index = TABS.map((_, slot) => String(slot + 1)).indexOf(event.key)
          if (index < 0 || now.modal || now.player || now.sheet || now.pack) return
          const target = event.target
          if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return
          event.preventDefault()
          setTab(TABS[index])
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [])

      const toggle = bvid => setSelected(current => {
        const next = new Set(current)
        if (next.has(bvid)) next.delete(bvid); else next.add(bvid)
        return next
      })
      const chosen = [...selected]

      const saveWatch = async input => {
        if (editor?.id) await request('/watches/update', { method: 'POST', body: { ...input, id: editor.id } })
        else await request('/watches', { method: 'POST', body: input })
        setEditor(null)
        await load()
      }
      const removeWatch = async () => {
        if (!editor?.id) return
        await request('/watches/delete', { method: 'POST', body: { id: editor.id } })
        if (watchId === editor.id) setWatchId('')
        setEditor(null)
        await load()
      }
      const run = async (id, all) => {
        try {
          await request('/watches/run', { method: 'POST', body: all ? { all: true } : { id } })
          await load(true)
        } catch (error) { fail(error) }
      }
      const draftTopics = async ({ watchId: scope, focus }) => {
        setDrafting(true)
        try {
          const body = { watchId: scope || null }
          if (focus) body.focus = focus
          const reply = await request('/topics', { method: 'POST', body })
          if (reply?.set) topics.put(reply.set)
        } finally { setDrafting(false) }
      }
      const stop = async () => {
        const id = runners?.active?.watchId
        if (!id) return
        await request('/watches/cancel', { method: 'POST', body: { id } }).catch(error => fail(error))
        await load(true)
      }
      const summarize = async ids => {
        if (!ids.length) return
        try { await request('/summaries', { method: 'POST', body: { bvids: ids } }) } catch (error) { fail(error) }
        setSelected(new Set())
        await load(true)
      }
      const download = async ids => {
        if (!ids.length) return
        try {
          await request('/downloads', { method: 'POST', body: { bvids: ids } })
          notify(t('downloadQueuedToast', { count: ids.length }))
        } catch (error) { fail(error) }
        setSelected(new Set())
        await load(true)
      }
      const itemAction = async (item, action) => {
        try {
          await request(item.kind === 'render' ? '/renders/action' : '/downloads/action', { method: 'POST', body: { id: item.id, action } })
        } catch (error) { fail(error) }
        await load(true)
        void library.load()
      }
      const clearDownloads = async () => {
        if (!window.confirm(t('confirmClearDownloads'))) return
        try { await request('/downloads', { method: 'DELETE' }) } catch (error) { fail(error) }
        await load(true)
        void library.load()
      }
      const clearRenders = async () => {
        try { await request('/renders/action', { method: 'POST', body: { action: 'clear' } }) } catch (error) { fail(error) }
        await load(true)
        void library.load()
      }
      const startRender = async input => {
        await request('/renders', { method: 'POST', body: input })
        notify(t('renderQueuedToast'))
        await load(true)
        void library.load()
      }
      const copy = async video => {
        try {
          await navigator.clipboard.writeText(bilibiliUrl(video.bvid))
          notify(t('copied'))
        } catch { notify(video.bvid) }
      }
      const goStudio = downloadId => {
        if (downloadId) setStudioId(downloadId)
        setPlayer(null)
        setSheet(null)
        setPackId(null)
        setFocusPlan(null)
        setTab('studio')
      }
      /** A breakdown becomes a plan draft on whatever original the user picks; missing fields stay blank server-side. */
      const makePlanFromBreakdown = async downloadId => {
        if (!planPick || planMaking) return
        setPlanMaking(true)
        try {
          const reply = await request('/plans/from-breakdown', { method: 'POST', body: { breakdown: planPick, downloadId } })
          const created = reply?.plan || null
          setPlanPick(null)
          goStudio(downloadId)
          if (created?.id) setFocusPlan({ planId: created.id, downloadId })
          notify(t('planCreated'))
          await load(true)
        } catch (error) { fail(error, t('planFailed')) } finally { setPlanMaking(false) }
      }
      const goTab = id => {
        setPlayer(null)
        setSheet(null)
        setPackId(null)
        setTab(id)
      }
      const setInspirationCount = useCallback(count => patch({ inspirationCount: count }), [patch])

      const mergeProject = next => {
        if (!next || typeof next.id !== 'string') return
        patch(current => {
          const list = projectList(current)
          return { projects: list.some(item => item.id === next.id) ? list.map(item => item.id === next.id ? next : item) : [...list, next] }
        })
      }
      const attempt = async (work, fallback = t('proj.failed')) => {
        try { return await work() } catch (error) { fail(error, fallback); return null }
      }
      const attachTo = async (id, bvids) => {
        if (!id || !bvids.length) return
        setAttaching(true)
        try {
          const reply = await request('/projects/attach', { method: 'POST', body: { id, bvids } })
          mergeProject(reply?.project)
          notify(t('proj.attached', { count: bvids.length }))
          setSelected(new Set())
          goTab('library')
          await load(true)
          void library.load()
        } catch (error) { fail(error, t('proj.failed')) } finally { setAttaching(false) }
      }
      const chooseProject = async id => {
        if (id === activeProjectId) return true
        const ok = await attempt(async () => {
          const reply = await request('/projects/active', { method: 'POST', body: { id } })
          patch({ activeProject: reply && 'activeProject' in reply ? reply.activeProject : id })
          return true
        })
        if (!ok) return false
        const picked = projects.find(item => item.id === id)
        if (!id) setWatchId('')
        notify(id ? t('proj.switched', { title: picked?.title || '' }) : t('proj.cleared'))
        void load(true)
        return true
      }
      const createProject = async ({ title, targets }) => {
        const draft = projectDialog || {}
        let reply
        try {
          reply = await request('/projects', { method: 'POST', body: { title, targets, topic: draft.topic || null, watch: true } })
        } catch (error) { fail(error, t('proj.failed')); throw error }
        const created = reply?.project || null
        patch(current => ({
          projects: Array.isArray(reply?.projects) ? reply.projects : created ? [...projectList(current).filter(item => item.id !== created.id), created] : projectList(current),
          activeProject: typeof reply?.activeProject === 'string' ? reply.activeProject : created?.id || current.activeProject || null
        }))
        setProjectDialog(null)
        notify(t(created && !created.watchId ? 'proj.createdNoWatch' : 'proj.created', { title: created?.title || title }))
        if (draft.attach?.length && created?.id) { await attachTo(created.id, draft.attach); return }
        if (created?.watchId) setWatchId(created.watchId)
        goTab('board')
        await load(true)
      }
      const pickProject = async id => {
        const pending = picker?.attach || null
        setPicker(null)
        if (!(await chooseProject(id))) return
        if (pending?.length) await attachTo(id, pending)
      }
      const deleteProject = async target => {
        if (!window.confirm(t('proj.confirmDelete', { title: target.title || '' }))) return
        const reply = await attempt(() => request('/projects/delete', { method: 'POST', body: { id: target.id } }))
        if (!reply) return
        patch(current => ({
          projects: Array.isArray(reply.projects) ? reply.projects : projectList(current).filter(item => item.id !== target.id),
          activeProject: 'activeProject' in reply ? reply.activeProject : current.activeProject === target.id ? null : current.activeProject
        }))
        if (packId === target.id) setPackId(null)
        notify(t('proj.deleted'))
        void load(true)
      }
      const projectSource = target => (data?.downloads || []).find(item => idList(target?.downloadIds).includes(item.id) && item.status === 'done')?.id
        || sources.find(item => projectHas(target, item) && item.status === 'done' && item.exists !== false)?.id || null
      const latestLink = target => {
        const links = target?.publish?.links || {}
        return targetsOf(target).map(id => links[id]).find(Boolean) || links.tiktok || links.youtube || null
      }
      const goStage = id => {
        if (!project) return
        if (id === 'topic') goTab('topics')
        else if (id === 'reference') { if (projectWatch) setWatchId(projectWatch); goTab('board') }
        else if (id === 'clip') goStudio(projectSource(project))
        else goTab('publish')
      }
      const nextStep = () => {
        if (!project) return
        if (stage === 'topic') goStage('reference')
        else if (stage === 'reference') goTab('library')
        else if (stage === 'clip') goStage('clip')
        else if (stage === 'published' && latestLink(project)) window.open(latestLink(project), '_blank', 'noopener,noreferrer')
        else goTab('publish')
      }
      const generatePackage = id => attempt(async () => {
        const reply = await request('/projects/package', { method: 'POST', body: { id } })
        mergeProject(reply?.project)
        notify(t('pack.generated'))
        void load(true)
      })
      const pickCover = (id, at) => attempt(async () => {
        const reply = await request(`/projects/cover?id=${encodeURIComponent(id)}&at=${encodeURIComponent(at)}`)
        const coverUrl = typeof reply?.coverUrl === 'string' ? reply.coverUrl : null
        patch(current => ({
          projects: projectList(current).map(item => item.id === id && item.publish
            ? { ...item, coverUrl, publish: { ...item.publish, coverAt: at, checks: { ...(item.publish.checks || {}), cover: true } } } : item)
        }))
        notify(t('pack.coverSaved'))
        void load(true)
        return coverUrl
      })
      const saveTransform = (id, transform) => attempt(async () => {
        const reply = await request('/projects/update', { method: 'POST', body: { id, transform } })
        mergeProject(reply?.project)
        notify(t('pack.transformSaved'))
        void load(true)
      })
      const savePublishLink = (id, platform, url) => attempt(async () => {
        const reply = await request('/projects/publish', { method: 'POST', body: { id, platform, url } })
        if (reply?.project) mergeProject(reply.project)
        else {
          patch(current => ({
            projects: projectList(current).map(item => item.id === id && item.publish
              ? { ...item, stage: 'published', publish: { ...item.publish, links: { ...(item.publish.links || {}), [platform]: url } } } : item)
          }))
        }
        notify(t('pack.linkSaved', { platform: TARGET_NAMES[platform] }))
        void load(true)
      })
      const exportPackage = id => request('/projects/export', { method: 'POST', body: { id } })
      const copyPack = async text => { notify((await copyText(text)) ? t('copied') : t('tcCopyFailed')) }
      const copyExportPath = async text => { notify((await copyText(text)) ? t('pack.exportCopied') : t('tcCopyFailed')) }

      const freshCount = base.filter(video => video.fresh || (activeWatch?.lastRun?.fresh || []).includes(video.bvid)).length
      const totals = data?.boardStats || null
      const prior = activeWatch
        ? (data?.state?.runs || []).filter(run => run.watchId === activeWatch.id && run.status === 'done')[1]?.stats || null
        : totals?.previous || null
      const boardEngagement = (() => {
        const values = base.map(video => video.engagement).filter(Number.isFinite)
        return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null
      })()
      const boardVelocity = base.reduce((best, video) => Math.max(best, video.velocity?.perHour ?? 0), 0)
      const avgEngagement = activeWatch || !Number.isFinite(totals?.engagement) ? boardEngagement : totals.engagement
      const topVelocity = activeWatch || !Number.isFinite(totals?.velocity) ? boardVelocity : totals.velocity
      const deltaOf = key => prior && Number.isFinite(prior[key]) ? key === 'matched' ? base.length - prior[key] : key === 'fresh' ? freshCount - prior[key] : (Number.isFinite(key === 'engagement' ? avgEngagement : topVelocity) ? (key === 'engagement' ? avgEngagement : topVelocity) - prior[key] : null) : null
      const arrow = (delta, format) => Number.isFinite(delta) && Math.abs(delta) > (format === 'percent' ? 0.0005 : format === 'velocity' ? 0.5 : 0)
        ? h('small', { className: delta > 0 ? 'vw-delta vw-rise' : 'vw-delta vw-fall' },
            format === 'percent' ? `${delta > 0 ? '+' : '−'}${Math.abs(delta * 100).toFixed(1)}` : `${delta > 0 ? '+' : '−'}${compact(Math.abs(Math.round(delta)))}`)
        : null
      const scope = activeWatch ? activeWatch.name : t('all')
      const stats = activeWatch?.lastRun?.stats
      const overline = activeWatch
        ? [t('platform.bilibili'), t('days7', { n: activeWatch.days }), t('ruleMinPlay', { value: compact(activeWatch.minPlay || 0) }), activeWatch.maxFans ? t('ruleMaxFans', { value: compact(activeWatch.maxFans) }) : null]
        : [t('platform.bilibili'), `${t('monitors')} ${watches.length}`]
      const subtitle = [
        activeWatch ? (activeWatch.keywords || []).join(' / ') : t('videos', { count: base.length }),
        stats ? t('funnel', { searched: stats.searched ?? 0, candidates: stats.candidates ?? 0, matched: stats.matched ?? 0 }) : null,
        activeWatch?.lastRun ? clock(activeWatch.lastRun.at) : activeWatch ? t('never') : null,
        activeWatch?.lastRun ? sourceText(t, activeWatch.lastRun.source) : null
      ].filter(Boolean).join(' · ')

      const sheetVideo = sheet ? (data?.board || []).find(video => video.bvid === sheet) || null : null
      const sheetSource = sheetVideo ? sourceFor(downloads, sheetVideo.bvid) : null
      const push = Boolean(sheetVideo) && !narrow
      const sheetShown = useRef(false)
      const sheetSwap = sheetShown.current
      useEffect(() => { sheetShown.current = Boolean(sheetVideo) })
      useEffect(() => {
        if (!push) return
        const timer = setTimeout(() => revealCard(rootRef.current, sheet), 400)
        return () => clearTimeout(timer)
      }, [push, sheet])
      const sources = lib.items.filter(item => item.kind === 'source')
      const readySources = sources.filter(item => item.status === 'done' && item.exists !== false)
      const planSourceRow = item => h('li', { key: item.id },
        h('button', {
          type: 'button', className: 'vw-plan-source', 'data-source': item.id, disabled: planMaking,
          onClick: () => { void makePlanFromBreakdown(item.id) }
        },
          h(Thumb, { item }),
          h('span', null,
            h('b', null, item.title || item.id),
            h('small', null, specText(t, item) || item.author || ''))))
      /** `/library` may predate plan ids; fall back to the render records in `/state`. */
      const renderItems = lib.items.filter(item => item.kind === 'render')
        .map(item => item.planId ? item : { ...item, planId: renders.find(render => render.id === item.id)?.planId || null })
      const renderRecords = renders
      const packProject = packId ? projects.find(item => item.id === packId) || null : null
      const packRenders = useMemo(() => {
        if (!packProject) return { done: null, active: false }
        const ids = idList(packProject.renderIds)
        const pool = new Map()
        for (const record of renderRecords) if (ids.includes(record.id)) pool.set(record.id, { ...record })
        for (const item of renderItems) {
          if (!ids.includes(item.id)) continue
          const record = pool.get(item.id) || {}
          pool.set(item.id, { ...record, ...item, duration: Number.isFinite(item.duration) ? item.duration : record.duration ?? null, aspect: item.aspect || record.aspect || null })
        }
        const list = [...pool.values()]
        const done = list.filter(item => item.status === 'done').sort((left, right) => (right.finishedAt || right.createdAt || 0) - (left.finishedAt || left.createdAt || 0))
        return { done: done[0] || null, active: list.some(isActive) }
      }, [packProject, renderRecords, renderItems])
      useEffect(() => { if (packId && data && !packProject) setPackId(null) }, [packId, data, packProject])
      const counts = {
        board: (data?.board || []).length,
        topics: topics.latest?.items?.length || 0,
        library: lib.stats.sources + lib.stats.renders,
        studio: renderItems.filter(isActive).length,
        publish: projects.filter(item => projectStage(item, data) === 'package').length,
        inspirations: data?.inspirationCount || 0
      }
      const pulses = { board: busy, topics: drafting, library: downloading, studio: rendering }

      const scanAction = tab !== 'board' ? null
        : busy ? h('button', { className: 'vw-primary', onClick: stop, 'data-dsh-no-drag': '' }, h(Icon, { name: 'pause', size: 13 }), h('span', null, t('stop')))
          : h('button', { className: 'vw-primary', onClick: () => run(activeWatch?.id, !activeWatch), disabled: !watches.length, 'data-dsh-no-drag': '' },
            h(Icon, { name: 'play', size: 13 }), h('span', null, activeWatch ? `${t('run')} · ${activeWatch.name}` : t('run')))

      const board = h('div', { className: 'vw-board' },
        h(WatchRail, {
          t, watches, watchId, total: (data?.board || []).length, accounts, platforms,
          tools: data?.tools,
          onPick: setWatchId, onEdit: setEditor, onAdd: () => setEditor({}), onAccounts: () => setAccountsOpen(true)
        }),
        h('main', { className: 'vw-main' },
          h('header', { className: 'vw-head' },
            h('div', { className: 'vw-head-main' },
              h('p', { className: 'vw-overline' }, overline.filter(Boolean).map((text, index) => h(React.Fragment, { key: index }, index ? h('i', { className: 'vw-sep' }) : null, h('span', null, text)))),
              h('h1', { title: scope }, scope),
              h('p', { className: 'vw-sub' }, subtitle),
              project ? h('div', { className: 'vw-projline', 'data-project': project.id },
                h('span', { className: 'vw-badge' }, t('proj.collected', { count: idList(project.downloadIds).length })),
                projectWatch ? h('label', { className: 'vw-toggle vw-projline-toggle' },
                  h('input', { type: 'checkbox', name: 'project-watch', checked: watchId === projectWatch, onChange: event => setWatchId(event.target.checked ? projectWatch : '') }),
                  h('span', null, t('proj.onlyWatch')))
                  : h('span', { className: 'vw-note' }, t('proj.noWatch'))) : null),
            h('dl', { className: 'vw-stats' },
              h('div', null, h('dt', null, t('matched')), h('dd', null, String(base.length))),
              h('div', null, h('dt', null, t('freshLabel')), h('dd', null, String(freshCount), arrow(deltaOf('fresh'), 'count'))),
              h('div', null, h('dt', null, t('avgEngagement')), h('dd', null,
                Number.isFinite(avgEngagement) ? (avgEngagement * 100).toFixed(1) : '—',
                Number.isFinite(avgEngagement) ? h('small', null, '%') : null, arrow(deltaOf('engagement'), 'percent'))),
              h('div', null, h('dt', null, t('maxVelocity')), h('dd', null,
                topVelocity ? compact(Math.round(topVelocity)) : '—',
                topVelocity ? h('small', null, t('perHour')) : null, arrow(deltaOf('velocity'), 'velocity'))))),
          scanProgress !== null ? h('div', { className: 'vw-progress-strip', role: 'progressbar', 'aria-label': t('scanProgress'), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': scanProgress },
            h('i', { style: { width: `${scanProgress}%` } })) : null,
          activeWatch?.lastRun?.warnings?.length
            ? h('p', { className: 'vw-note' }, [...new Set(activeWatch.lastRun.warnings.map(code => t(code === 'PAGE_COVERAGE' ? 'pageCoverage' : code === 'SEARCH_VERIFY' ? 'partialVerify' : code === 'STATS_PARTIAL' ? 'partialStats' : code === 'RANK_PARTIAL' ? 'partialRank' : 'partial')))].join(' · '))
            : null,
          activeWatch && !busy && budget && Number.isFinite(budget.requests)
            ? h('p', { className: 'vw-note vw-budget' }, t('budget', { requests: budget.requests, subtitles: budget.subtitles ?? 0, minutes: budget.minutes ?? 0 }))
            : null,
          h('div', { className: 'vw-filters' },
            h('label', { className: 'vw-searchbox' },
              h(Icon, { name: 'search', size: 15 }),
              h('input', { className: 'vw-search', type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: query, onChange: event => setQuery(event.target.value) })),
            h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('view') },
              ['videos', 'creators'].map(item => h('button', { key: item, type: 'button', 'aria-pressed': mode === item ? 'true' : 'false', onClick: () => setMode(item) },
                t(item === 'videos' ? 'viewVideos' : 'viewCreators')))),
            h('span', { className: 'vw-select' },
              h('select', { value: sort, onChange: event => setSort(event.target.value), 'aria-label': t('sort') },
                h('option', { value: 'heat' }, t('sortHeat')),
                h('option', { value: 'velocity' }, t('sortVelocity')),
                h('option', { value: 'ratio' }, t('sortRatio')),
                h('option', { value: 'play' }, t('sortPlay')),
                h('option', { value: 'new' }, t('sortNew'))),
              h(Icon, { name: 'chevron', size: 13 })),
            watches.length ? h(Toggle, { checked: onlyFresh, onChange: event => setOnlyFresh(event.target.checked), label: t('onlyFresh') }) : null,
            h('span', { className: 'vw-grow' }),
            h('button', { className: 'vw-icon vw-square', title: t('refresh'), onClick: () => load(), 'aria-label': t('refresh') }, h(Icon, { name: 'refresh', size: 15 }))),
          tagStats.length || creator || tagFilter.size ? h('div', { className: 'vw-chips', role: 'group', 'aria-label': t('tags_label') },
            h('span', { className: 'vw-chips-label', 'aria-hidden': 'true' }, t('tags_label')),
            creator ? h('button', { type: 'button', className: 'vw-chip vw-chip-creator', 'data-state': 'include', onClick: () => setCreator(null), 'aria-label': `${t('creatorFilter', { name: creator.author })} · ${t('close')}` },
              t('creatorFilter', { name: creator.author }), h(Icon, { name: 'close', size: 11 })) : null,
            [...tagStats, ...[...tagFilter.keys()].filter(tag => !tagStats.some(entry => folded(entry.tag) === folded(tag))).map(tag => ({ tag, count: 0 }))].map(entry => {
              const state = tagFilter.get(entry.tag) || null
              return h('button', {
                key: entry.tag, type: 'button', className: 'vw-chip', 'data-state': state || 'none', onClick: () => cycleTag(entry.tag),
                title: state === 'include' ? t('tagInclude') : state === 'exclude' ? t('tagExclude') : undefined,
                'aria-label': `${entry.tag}${state ? ` · ${t(state === 'include' ? 'tagInclude' : 'tagExclude')}` : ''}`
              }, entry.tag, entry.count ? h('span', null, entry.count) : null)
            })) : null,
          needsVerify && !activeAccount ? h('div', { className: 'vw-banner', role: 'alert' },
            h(Icon, { name: 'alert', size: 16 }),
            h('span', null, t('error.BILIBILI_VERIFY')),
            h('button', { className: 'vw-primary', onClick: () => setAccountsOpen(true) }, h(Icon, { name: 'user', size: 14 }), t('signIn'))) : null,
          view.error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, view.error, t('loadFailed'))) : null,
          !view.ready ? h(SkeletonGrid)
            : !watches.length ? h('div', { className: 'vw-empty' },
              h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'radar', size: 22 })),
              h('h2', null, t('addWatch')), h('p', null, t('empty')),
              h('div', { className: 'vw-empty-actions' },
                h('button', { className: 'vw-primary', onClick: () => setEditor({}) }, h(Icon, { name: 'plus', size: 14 }), t('addWatch')),
                activeAccount ? null : h('button', { className: 'vw-ghost vw-outline', onClick: () => setAccountsOpen(true) }, h(Icon, { name: 'user', size: 14 }), t('signIn'))))
              : mode === 'creators' ? (creators.length ? h(CreatorList, { t, creators, onPick: group => { setCreator({ mid: group.mid, author: group.author }); setMode('videos') } }) : h('p', { className: 'vw-empty-text' }, t('emptyBoard')))
                : videos.length ? h('div', { className: 'vw-grid' }, videos.map(video => {
                  const source = sourceFor(downloads, video.bvid)
                  return h(VideoCard, {
                    key: video.bvid, t, video, source, selected: selected.has(video.bvid), open: push && video.bvid === sheet,
                    onToggle: () => toggle(video.bvid), onOpen: () => setSheet(video.bvid), onSummarize: () => summarize([video.bvid]),
                    onDownload: () => download([video.bvid]), onStudio: () => goStudio(source?.id), onCopyLink: () => copy(video)
                  })
                })) : base.length ? h('div', { className: 'vw-empty-text' }, h('p', null, t('noFilterMatch')),
                  h('button', { className: 'vw-ghost vw-outline', onClick: () => { setQuery(''); setTagFilter(new Map()); setCreator(null); setOnlyFresh(false) } }, t('clearFilter')))
                  : h('p', { className: 'vw-empty-text' }, t('emptyBoard'))))

      return h('div', {
        className: 'vw-root', ref: rootRef, 'data-tab': tab, 'data-narrow': narrow ? 'true' : 'false',
        'data-push': push ? 'true' : undefined, style: push ? { '--vw-push': `${sheetWidth}px` } : undefined
      },
        h('div', { className: 'vw-ambient', 'aria-hidden': 'true' }, h('i', null), h('i', null), h('i', null)),
        h(TopNav, {
          t, tab, onTab: goTab, counts, pulses, runnerLabel, account: activeAccount,
          onAccounts: () => setAccountsOpen(true), onSettings: () => setSettings(true), action: scanAction,
          chip: project || projects.length ? h(ProjectBar, {
            t, project, stage, onNext: nextStep,
            onSwitch: () => setPicker({}), onNew: () => setProjectDialog({ title: '' }), onClear: () => { void chooseProject(null) }
          }) : null
        }),
        h('div', { ref: viewRef, className: 'vw-view', 'data-view': tab },
          tab === 'board' ? board
            : tab === 'topics' ? h(TopicsView, {
              t, drafting, onDraft: draftTopics, watchId, notify, onSettings: () => setSettings(true),
              data: { board: data?.board || [], reload: topics.load, watchName: activeWatch?.name || null },
              latestSet: topics.latest, onOpenVideo: setSheet, onBoard: () => goTab('board'),
              onBreakdownPlan: breakdown => setPlanPick(breakdown),
              onMakeTopic: topic => setProjectDialog({ title: String(topic?.title || '').trim().slice(0, 60), topic: topicSeed(topic) })
            })
              : tab === 'library' ? h(LibraryView, {
                t, lib, error: libError, dir: lib.dir || data?.state?.settings?.downloadDir || null,
                project, records: renderRecords, onPackage: setPackId, notify, fail, onLibrary: library.apply,
                onOpen: setPlayer, onAction: itemAction, onClear: clearDownloads, onStudio: goStudio, onBoard: () => goTab('board')
              })
                : tab === 'publish' ? h(PublishView, {
                  t, data,
                  onOpenPack: id => setPackId(id),
                  onTopics: () => goTab('topics'),
                  onBoard: () => goTab('board')
                })
                : tab === 'inspirations' ? h(InspirationView, {
                  t, notify, fail, onCount: setInspirationCount, onSettings: () => setSettings(true)
                })
                : h(StudioView, {
                  t, sources, renders: renderItems, records: renderRecords, project, onPackage: setPackId, selectedId: studioId, onSelect: setStudioId,
                  onSubmit: startRender, onAction: itemAction, onClear: clearRenders, onBoard: () => goTab('board'),
                  notify, onRefresh: () => { void load(true); void library.load() }, focusPlan, onFocusPlan: () => setFocusPlan(null)
                })),
        tab === 'board' && chosen.length ? h('footer', { className: 'vw-selbar', 'data-dsh-no-drag': '' },
          h('b', null, t('selected', { count: chosen.length })),
          h('i', { className: 'vw-sep-v', 'aria-hidden': 'true' }),
          h('button', { className: 'vw-ghost', onClick: () => summarize(chosen) }, h(Icon, { name: 'spark', size: 14 }), h('span', null, t('summarizeSelected'))),
          h('button', {
            className: 'vw-ghost vw-outline vw-attach', 'data-action': 'attach', disabled: attaching, 'aria-busy': attaching ? 'true' : undefined,
            title: project ? `${t('proj.attach')} · ${project.title || ''}` : t('proj.attachPick'),
            'aria-label': t(attaching ? 'proj.attaching' : project ? 'proj.attach' : 'proj.attachPick'),
            onClick: () => { if (project) void attachTo(project.id, chosen); else setPicker({ attach: chosen }) }
          }, h(Icon, { name: 'plus', size: 14 }), h('span', null, t(attaching ? 'proj.attaching' : project ? 'proj.attach' : 'proj.attachPick'))),
          h('button', { className: 'vw-primary', onClick: () => download(chosen) }, h(Icon, { name: 'download', size: 14 }), t('download')),
          h('button', { className: 'vw-icon', onClick: () => setSelected(new Set()), 'aria-label': t('clearSelection'), title: t('clearSelection') }, h(Icon, { name: 'close', size: 14 }))) : null,
        sheetVideo ? h(React.Fragment, null,
          narrow ? h('div', { className: 'vw-sheet-scrim', onMouseDown: () => setSheet(null), 'aria-hidden': 'true' }) : null,
          h(DetailSheet, {
            key: sheetVideo.bvid, t, video: sheetVideo, source: sheetSource,
            mediaUrl: sheetSource ? media.get(`source:${sheetSource.id}`) || null : null,
            playing: sheetPlay, width: sheetWidth, max: sheetMax, narrow, swap: sheetSwap, snapping, onResize: resizeSheet,
            onPlay: () => setSheetPlay(true), onStopPlay: () => setSheetPlay(false), onClose: () => setSheet(null),
            onSummarize: () => summarize([sheetVideo.bvid]), onDownload: () => download([sheetVideo.bvid]),
            onStudio: () => goStudio(sheetSource?.id), onLibrary: () => goTab('library'), onCopyLink: () => copy(sheetVideo)
          })) : null,
        player ? h(PlayerDialog, {
          t, item: lib.items.find(item => item.kind === player.kind && item.id === player.id) || player,
          video: player.bvid ? (data?.board || []).find(video => video.bvid === player.bvid) || null : null,
          onClose: () => setPlayer(null), onAction: itemAction, onStudio: goStudio,
          onSummary: bvid => { setPlayer(null); setSheet(bvid) }
        }) : null,
        editor ? h(WatchForm, {
          t, watch: editor.id ? editor : null, busy: false, onClose: () => setEditor(null),
          onSave: saveWatch, onDelete: removeWatch
        }) : null,
        settings && data?.state ? h(Settings, { t, ctx, data: { settings: data.state.settings, tools: data.tools }, onClose: () => setSettings(false), onSave: async patch => {
          await request('/settings', { method: 'POST', body: patch })
          setSettings(false)
          await load()
        } }) : null,
        accountsOpen ? h(Accounts, { t, view: accountView, notify, onClose: () => setAccountsOpen(false), onChanged: () => load(true) }) : null,
        packProject ? h(PackageSheet, {
          key: packProject.id, t, project: packProject, render: packRenders.done, rendering: packRenders.active, notify,
          onClose: () => setPackId(null),
          onGenerate: () => generatePackage(packProject.id),
          onCover: at => pickCover(packProject.id, at),
          onTransform: text => saveTransform(packProject.id, text),
          onPublish: (platform, url) => savePublishLink(packProject.id, platform, url),
          onExport: () => exportPackage(packProject.id),
          onCopy: copyPack,
          onCopyPath: copyExportPath,
          onStudio: () => goStudio(projectSource(packProject))
        }) : null,
        picker ? h(ProjectPicker, {
          t, projects, activeId: activeProjectId, attachCount: picker.attach?.length || 0, data,
          onPick: id => { void pickProject(id) }, onDelete: target => { void deleteProject(target) },
          onNew: () => { const attach = picker.attach; setPicker(null); setProjectDialog({ title: '', attach }) },
          onClose: () => setPicker(null)
        }) : null,
        planPick ? h(Dialog, { title: t('planPickSource'), closeLabel: t('close'), onClose: () => setPlanPick(null) },
          h('div', { className: 'vw-form vw-plan-picker' },
            planPick?.hook || planPick?.title ? h('p', { className: 'vw-note' }, planPick.hook || planPick.title) : null,
            readySources.length ? h('ul', { className: 'vw-plan-sources' }, readySources.map(planSourceRow))
              : h('p', { className: 'vw-note' }, t('planPickEmpty'))))
          : null,
        projectDialog ? h(ProjectDialog, { t, initial: projectDialog, onSubmit: createProject, onClose: () => setProjectDialog(null) }) : null,
        h(Toast, { toast }))
    }
    function SidebarLauncher({ ctx, service, t }) {
      const snapshot = useWorkbenchSnapshot(service)
      const entry = snapshot.catalog.find(item => item.sourcePackage === SIDEBAR_ID)
      const id = entry && snapshot.state.added.includes(entry.id) ? entry.id : null
      useLocaleCode(ctx)
      useEffect(() => {
        if (!snapshot.ready || !id) return
        let live = true
        Promise.resolve().then(() => live && service.open(id)).catch(() => {})
        return () => { live = false }
      }, [service, snapshot.ready, id])
      return h('div', { className: 'vw-root vw-opening' }, h('p', { role: 'status' }, snapshot.ready && id ? t('sidebar.opening') : t('loadFailed')))
    }

    function SidebarIcon({ ctx, service, size = 16 }) {
      const snapshot = useWorkbenchSnapshot(service)
      const panel = useSyncExternalStore(useCallback(listener => ctx.layout.panelInfo.subscribe(listener), [ctx]), () => ctx.layout.panelInfo.getSnapshot())
      const entry = snapshot.catalog.find(item => item.sourcePackage === SIDEBAR_ID)
      const active = panel.activePanelId === SIDEBAR_ID || (panel.activePanelId == null && entry?.id === snapshot.state.active && !snapshot.marketOpen)
      return h('span', { 'data-vw-sidebar-active': active ? 'true' : 'false', style: { display: 'inline-flex' } }, h(Icon, { name: 'radar', size }))
    }

    const CSS = `
.vw-root{--vw-bg:var(--dsw-alias-bg-base);--vw-layer-1:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-layer-2));--vw-layer-3:var(--dsw-alias-bg-layer-3,var(--dsw-alias-interactive-bg-active));--vw-media:black;--vw-on-media:white;--vw-card:var(--dsw-alias-bg-layer-2);--vw-line:var(--dsw-alias-border-l2);--vw-line-strong:var(--dsw-alias-border-l4);--vw-ink:var(--dsw-alias-label-primary);--vw-ink-2:var(--dsw-alias-label-secondary);--vw-ink-3:var(--dsw-alias-label-tertiary);--vw-ink-4:var(--dsw-alias-label-caption);--vw-primary:var(--dsw-alias-button-primary-fill);--vw-primary-hover:var(--dsw-alias-button-primary-hover);--vw-on-primary:var(--dsw-alias-label-primary-inverted);--vw-accent:var(--dsw-alias-link);--vw-hot:var(--dsw-alias-state-warn-primary);--vw-ok:var(--dsw-alias-state-success-primary);--vw-error:var(--dsw-alias-state-error-primary);--vw-hover:var(--dsw-alias-interactive-bg-hover);--vw-active:var(--dsw-alias-interactive-bg-active);--vw-glass:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 72%,transparent);--vw-serif:"Iowan Old Style","Palatino",Georgia,"Songti SC",serif;--vw-ease:cubic-bezier(.2,.8,.2,1);--vw-r-xs:var(--dsw-radius-xs,4px);--vw-r-sm:var(--dsw-radius-sm,8px);--vw-r-md:var(--dsw-radius-md,12px);--vw-r-lg:var(--dsw-radius-lg,16px);--vw-r-xl:var(--dsw-radius-xl,20px);--vw-r-panel:var(--dsw-radius-panel,28px);position:relative;display:flex;flex-direction:column;height:100%;min-height:0;overflow:clip;background:var(--vw-bg);color:var(--vw-ink);font-family:var(--dsw-font-family);font-size:14px;line-height:22px;container:vw/inline-size;-webkit-font-smoothing:antialiased}
.vw-root *,.vw-root *::before,.vw-root *::after{box-sizing:border-box}
.vw-root :where(button){font:inherit;color:inherit;cursor:pointer;border:0;background:none;text-align:inherit}
.vw-root :where(button):disabled{opacity:.5;cursor:default}
.vw-root :focus-visible{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-root :where(input,textarea,select){font:inherit;color:inherit}
.vw-root :where(h1,h2,h3,p,dl,dt,dd,ul,ol){margin:0;padding:0}
.vw-root :where(ul,ol){list-style:none}
.vw-ambient{position:absolute;inset:0;overflow:clip;pointer-events:none}
.vw-ambient i{position:absolute;width:52vmax;height:52vmax;border-radius:50%;filter:blur(80px);opacity:.34;animation:vw-drift 46s ease-in-out infinite alternate}
.vw-ambient i:nth-child(1){left:-20vmax;top:-26vmax;background:radial-gradient(circle,color-mix(in srgb,var(--vw-accent) 22%,transparent),transparent 68%)}
.vw-ambient i:nth-child(2){right:-16vmax;top:-12vmax;background:radial-gradient(circle,color-mix(in srgb,var(--vw-primary) 18%,transparent),transparent 68%);animation-delay:-16s}
.vw-logo{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:var(--vw-r-sm);background:color-mix(in srgb,var(--vw-accent) 14%,transparent);color:var(--vw-accent)}
.vw-runner i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--vw-hot);animation:vw-pulse 1.4s ease-in-out infinite}
.vw-primary{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border-radius:var(--vw-r-md);background:var(--vw-primary);color:var(--vw-on-primary);font-size:13px;white-space:nowrap;transition:background .15s,transform .2s var(--vw-ease)}
.vw-primary:hover{background:var(--vw-primary-hover)}
.vw-primary:active{transform:scale(.97)}
.vw-ghost{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 10px;border-radius:var(--vw-r-md);color:var(--vw-ink-2);font-size:13px;white-space:nowrap;transition:background .15s,color .15s}
.vw-ghost:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-soft{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px var(--vw-line);color:var(--vw-ink-2);font-size:12.5px;white-space:nowrap;transition:box-shadow .18s var(--vw-ease),color .18s}
.vw-soft:hover{box-shadow:inset 0 0 0 1px var(--vw-line-strong);color:var(--vw-ink)}
.vw-danger{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 10px;border-radius:var(--vw-r-md);color:var(--vw-error);font-size:13px}
.vw-danger:hover{background:color-mix(in srgb,var(--vw-error) 10%,transparent)}
.vw-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:var(--vw-r-md);color:var(--vw-ink-2);transition:background .15s,color .15s}
.vw-toolbar .vw-primary{height:34px;border-radius:999px;padding:0 16px}
.vw-note{font-size:11.5px;line-height:17px;color:var(--vw-ink-3)}
.vw-error{padding:10px 14px;border-radius:var(--vw-r-md);background:color-mix(in srgb,var(--vw-error) 10%,transparent);color:var(--vw-error);font-size:12.5px;line-height:19px}
.vw-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:72px 24px;margin:auto 0;text-align:center}
.vw-empty h2{font-size:20px;line-height:28px;font-weight:400}
.vw-empty p{max-width:46ch;color:var(--vw-ink-3);font-size:13px;line-height:21px}
.vw-empty-text{margin:auto;padding:64px 20px;color:var(--vw-ink-3);font-size:13px;text-align:center}
.vw-toast{position:absolute;z-index:22;left:50%;bottom:84px;transform:translateX(-50%);max-width:calc(100% - 32px);padding:8px 14px;border-radius:999px;background:var(--vw-primary);color:var(--vw-on-primary);box-shadow:var(--dsw-elevation-prominent);font-size:13px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;animation:vw-rise .35s var(--vw-ease) both}
.vw-scrim{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:max(20px,var(--dsh-frame-top-clearance,48px)) 20px 20px;background:var(--dsw-alias-bg-mask-1);animation:vw-fade .18s both}
.vw-dialog{width:min(480px,100%);max-height:100%;-webkit-app-region:no-drag;display:flex;flex-direction:column;overflow:auto;border-radius:22px;background:var(--vw-card);box-shadow:var(--dsw-elevation-prominent);animation:vw-pop .35s var(--vw-ease) both;container-type:inline-size}
.vw-dialog.vw-tall{max-height:min(100%,calc(100vh - 40px));overflow:hidden}
.vw-wide{width:min(560px,100%)}
.vw-dialog>header{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 18px;border-bottom:1px solid var(--vw-line)}
.vw-dialog h2{flex:1;font-size:18px;line-height:1.4;font-weight:600;letter-spacing:-.01em}
.vw-form{display:flex;flex-direction:column;gap:12px;padding:16px 18px 18px}
.vw-form-tall{flex:1;min-height:0;gap:0;overflow:hidden;padding:0 18px 16px}
.vw-form-scroll{display:flex;flex-direction:column;gap:0;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;padding:4px 2px 14px;margin:0 -2px;scrollbar-width:thin}
.vw-form-tall>footer{flex:none;padding-top:14px;margin-top:2px;border-top:1px solid var(--vw-line)}
.vw-dialog footer .vw-primary{height:34px;border-radius:999px;padding:0 20px}
.vw-dialog footer .vw-ghost{height:34px;border-radius:999px;padding:0 14px}
.vw-dialog footer .vw-danger{height:34px;border-radius:999px}
.vw-fold{flex:none;margin:10px 0 0;border-radius:14px;background:color-mix(in srgb,var(--vw-ink) 3.5%,transparent);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-fold:first-child{margin-top:2px}
.vw-fold:last-child{margin-bottom:2px}
.vw-fold+.vw-fold{border-top:0}
.vw-fold-head{display:flex;align-items:center;gap:8px;width:100%;height:42px;padding:0 12px;color:var(--vw-ink);font-size:13.5px;line-height:42px;border-radius:14px}
.vw-fold-head:hover{background:color-mix(in srgb,var(--vw-ink) 2.5%,transparent)}
.vw-fold-head:hover svg{color:var(--vw-ink-2)}
.vw-fold-head svg{flex:none;color:var(--vw-ink-4);transition:transform .2s var(--vw-ease)}
.vw-fold:not(.vw-fold-open) .vw-fold-head svg{transform:rotate(-90deg)}
.vw-fold-head b{flex:1;font-weight:600;font-size:13.5px;min-width:0}
.vw-fold-count{min-width:0;height:auto;padding:0 2px;border-radius:0;background:none;color:var(--vw-accent);font-size:11px;line-height:1;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}
.vw-fold-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0 12px 16px;align-items:start;min-width:0;max-width:100%}
.vw-span{grid-column:1/-1}
.vw-schedule-field{display:grid;gap:10px;min-width:0;max-width:100%;padding:9px 0 2px;border-top:1px dashed var(--vw-line)}
.vw-pair{display:flex;align-items:center;gap:8px;min-width:0}
.vw-pair>.vw-unit{flex:1;min-width:0}
.vw-dash{flex:none;color:var(--vw-ink-4);font-size:12px}
.vw-inline{display:flex;align-items:center;gap:10px;min-width:0}
.vw-inline>input{flex:1;min-width:0}
.vw-seg{display:flex;flex-wrap:wrap;align-items:center;gap:2px;align-self:flex-start;width:fit-content;max-width:100%;min-width:0;padding:3px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px var(--vw-line)}
.vw-seg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;width:100%;align-self:stretch}
.vw-seg-grid button{min-width:0;padding:0 6px;overflow:hidden;text-overflow:ellipsis}
.vw-seg button{height:28px;min-width:30px;padding:0 10px;border-radius:7px;color:var(--vw-ink-3);font-size:12px;line-height:28px;white-space:nowrap;transition:background .15s,color .15s}
.vw-seg button:hover{color:var(--vw-ink)}
.vw-seg button[aria-pressed=true]{background:var(--vw-layer-3);color:var(--vw-ink);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
@container (max-width:520px){.vw-fold-body{grid-template-columns:minmax(0,1fr)}.vw-span{grid-column:auto}}
.vw-unit{position:relative;display:flex;align-items:center}
.vw-unit>i{position:absolute;right:11px;color:var(--vw-ink-4);font-size:11.5px;font-style:normal;pointer-events:none}
.vw-unit>input{padding-right:36px}
.vw-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}
.vw-row:has(>.vw-narrow){grid-template-columns:minmax(0,1fr) 124px}
.vw-row>.vw-field{min-width:0}
.vw-field{display:grid;gap:6px;min-width:0;max-width:100%}
.vw-field>span{color:var(--vw-ink-2);font-size:12.5px;line-height:18px;font-weight:500}
.vw-form input:not([type=checkbox]),.vw-form textarea{width:100%;height:34px;padding:0 11px;border:0;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px var(--vw-line);color:var(--vw-ink);font-size:13px;outline:0;transition:box-shadow .18s var(--vw-ease),background .18s}
.vw-form textarea{height:auto;min-height:64px;padding:8px 11px;line-height:20px;resize:none}
.vw-form :where(input,textarea,select):focus,.vw-form :where(input,textarea,select):focus-visible{outline:0}
.vw-form input:not([type=checkbox]):focus,.vw-form textarea:focus{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-form input:not([type=checkbox]):hover,.vw-form textarea:hover{box-shadow:inset 0 0 0 1px var(--vw-line-strong)}
.vw-form input:not([type=checkbox]):focus:hover,.vw-form textarea:focus:hover{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-field .vw-select{display:flex;width:100%}
.vw-field .vw-select select{width:100%;height:34px;padding:0 28px 0 11px;border-radius:10px;box-shadow:inset 0 0 0 1px var(--vw-line);color:var(--vw-ink);font-size:13px;transition:box-shadow .18s}
.vw-field .vw-select select:hover{box-shadow:inset 0 0 0 1px var(--vw-line-strong)}
.vw-field .vw-select select:focus{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-field .vw-select svg{right:10px}
.vw-path{display:flex;align-items:center;gap:8px}
.vw-path>input{flex:1;min-width:0;text-overflow:ellipsis}
.vw-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:38px;padding:2px 0;color:var(--vw-ink-2);font-size:12.5px;font-weight:500;cursor:pointer}
.vw-switch-side{display:inline-flex;align-items:center;gap:9px;flex:none}
.vw-switch-state{font-size:11.5px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-switch-row:has(input:checked) .vw-switch-state{color:var(--vw-ink-2)}
.vw-switch-row input{position:relative;flex:none;width:38px;height:22px;margin:0;border-radius:999px;background:var(--vw-layer-3);box-shadow:inset 0 0 0 1px var(--vw-line);appearance:none;-webkit-appearance:none;cursor:pointer;transition:background .2s}
.vw-switch-row input::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:var(--vw-ink-3);transition:transform .25s var(--vw-ease),background .2s}
.vw-switch-row input:checked{background:var(--vw-primary);box-shadow:none}
.vw-switch-row input:checked::after{transform:translateX(16px);background:var(--vw-on-primary)}
.vw-switch-row input:focus-visible{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-form input[type=checkbox]:not([role=switch]){width:16px;height:16px;margin:0;accent-color:var(--vw-primary)}
.vw-form footer,.vw-dialog footer{display:flex;align-items:center;gap:8px;padding-top:6px}
.vw-opening{align-items:center;justify-content:center;color:var(--vw-ink-3)}
.vw-account{display:inline-flex;align-items:center;gap:7px;max-width:22ch;height:34px;padding:0 12px 0 7px;border-radius:999px;background:var(--vw-glass);backdrop-filter:blur(24px) saturate(160%);box-shadow:var(--dsw-elevation-soft);color:var(--vw-ink-2);font-size:12.5px;transition:background .15s,color .15s}
.vw-account:hover{background:var(--vw-card);color:var(--vw-ink)}
.vw-account-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-account.vw-signed{color:var(--vw-ink)}
.vw-avatar{display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:50%;object-fit:cover;background:var(--vw-hover);color:var(--vw-ink-3)}
.vw-accounts{gap:16px}
.vw-platform{display:flex;flex-direction:column;gap:8px}
.vw-platform>header{display:flex;align-items:center;gap:8px}
.vw-platform h3{font-size:13px;line-height:20px;font-weight:600}
.vw-platform[data-platform]:not([data-platform=bilibili]) h3{color:var(--vw-ink-3);font-weight:500}
.vw-account-list{display:flex;flex-direction:column;gap:6px}
.vw-account-list li{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:var(--vw-r-md);background:var(--vw-hover)}
.vw-account-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.vw-account-main b{font-weight:500;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-account-main span{font-size:11.5px}
.vw-account-list .vw-ghost,.vw-account-list .vw-danger{height:28px;padding:0 8px;font-size:12px}
.vw-ok{color:var(--vw-ok)}
.vw-bad{color:var(--vw-error)}
.vw-badge{padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--vw-primary) 12%,transparent);color:var(--vw-accent);font-size:11px;line-height:18px}
.vw-qr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;border-radius:var(--vw-r-lg);background:var(--vw-hover)}
.vw-qr img{width:184px;height:184px;image-rendering:pixelated;border-radius:var(--vw-r-md);background:var(--dsw-alias-bg-base)}
.vw-qr[data-status=expired] img{opacity:.25}
.vw-qr p{font-size:12.5px;color:var(--vw-ink-2)}
.vw-row>.vw-narrow{flex:0 0 96px}
.vw-creators{display:flex;flex-direction:column;padding:4px 16px;border-radius:var(--vw-r-xl);background:var(--vw-card);box-shadow:var(--dsw-elevation-soft)}
.vw-creator{display:grid;grid-template-columns:minmax(140px,1.2fr) auto auto minmax(0,2fr) auto;align-items:center;gap:16px;padding:12px 0;border-bottom:.5px solid var(--vw-line)}
.vw-creator:last-child{border-bottom:0}
.vw-creator a{color:inherit;text-decoration:none}
.vw-creator a:hover{color:var(--vw-accent)}
.vw-creator-main{display:flex;flex-direction:column;min-width:0}
.vw-creator-main b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-creator-main span{font-size:11.5px;color:var(--vw-ink-3)}
.vw-creator-hits{font-size:13px;font-weight:500;color:var(--vw-ink);font-variant-numeric:tabular-nums}
.vw-creator-best{font-family:var(--vw-serif);font-style:italic;font-size:15px;color:var(--vw-ink)}
.vw-creator .vw-creator-top{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--vw-ink-3);font-size:12px}
.vw-creator>button{justify-self:end;height:28px;padding:0 10px;background:var(--vw-hover);font-size:12px}
.vw-creator>button:hover{background:var(--vw-active);color:var(--vw-ink)}
@keyframes vw-drift{to{transform:translate3d(5vmax,3vmax,0) scale(1.12)}}
@keyframes vw-pulse{50%{opacity:.3}}
@keyframes vw-fade{from{opacity:0}}
@keyframes vw-pop{from{opacity:0;transform:scale(.94) translateY(10px)}}
.vw-toolbar{position:relative;z-index:20;display:flex;align-items:center;gap:12px;flex:none;height:var(--dsh-frame-top-clearance,48px);min-height:48px;padding:0 16px}
.vw-brand{display:flex;align-items:center;gap:8px;color:var(--vw-ink-3);font-size:12.5px;line-height:16px;white-space:nowrap}
.vw-brand b{font-weight:500;color:var(--vw-ink-2)}
.vw-logo{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:linear-gradient(145deg,color-mix(in srgb,var(--vw-accent) 22%,transparent),color-mix(in srgb,var(--vw-hot) 14%,transparent));box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink)}
.vw-nav{display:flex;gap:2px;padding:4px;border-radius:var(--vw-r-lg);background:var(--vw-glass);backdrop-filter:blur(24px) saturate(160%);box-shadow:inset 0 0 0 .5px var(--vw-line),var(--dsw-elevation-soft)}
.vw-nav button{position:relative;height:32px;padding:0 13px;border-radius:var(--vw-r-md);color:var(--vw-ink-3);font-size:13px;line-height:32px;white-space:nowrap;transition:background .18s var(--vw-ease),color .18s var(--vw-ease)}
.vw-nav button:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-nav button[aria-current=page]{background:var(--vw-primary);color:var(--vw-on-primary)}
.vw-n{display:inline-block;margin-left:6px;font-size:10.5px;line-height:16px;opacity:.5;font-variant-numeric:tabular-nums}
.vw-pulse{position:absolute;right:6px;top:6px;width:5px;height:5px;border-radius:50%;background:var(--vw-ok);box-shadow:0 0 0 3px color-mix(in srgb,var(--vw-ok) 16%,transparent);animation:vw-breathe 1.6s ease-in-out infinite}
.vw-runner{display:inline-flex;align-items:center;gap:7px;height:30px;max-width:260px;padding:0 11px;border-radius:999px;background:var(--vw-glass);backdrop-filter:blur(20px);color:var(--vw-ink-3);font-size:12px;white-space:nowrap;overflow:hidden}
.vw-runner i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--vw-hot);animation:vw-pulse 1.4s ease-in-out infinite}
.vw-runner span{overflow:hidden;text-overflow:ellipsis}
.vw-toolbar .vw-icon{width:34px;height:34px;border-radius:50%;background:var(--vw-glass);backdrop-filter:blur(20px);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-toolbar .vw-primary{height:34px;border-radius:999px;padding:0 15px;font-size:12.5px;font-weight:500}
.vw-account{display:inline-flex;align-items:center;gap:8px;max-width:22ch;height:34px;padding:0 12px 0 5px;border-radius:999px;background:var(--vw-glass);backdrop-filter:blur(20px);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-2);font-size:12.5px;transition:background .16s,color .16s}
.vw-account:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-num{font-variant-numeric:tabular-nums}
.vw-outline{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-view{position:relative;z-index:1;flex:1;min-height:0;overflow:auto;scrollbar-width:thin;container:vw/inline-size;transition:margin-right .36s var(--vw-ease)}
.vw-root[data-push=true] .vw-view{margin-right:var(--vw-push)}
body.vw-resizing .vw-view{transition:none}

.vw-board{display:flex;height:100%;min-height:0;padding:0 0 0 8px}
.vw-rail{width:216px;flex:none;display:flex;flex-direction:column;padding:8px 14px 20px 8px;overflow:auto;scrollbar-width:none}
.vw-rail-head{display:flex;align-items:center;justify-content:space-between;height:28px;padding:0 8px;margin-bottom:4px}
.vw-rail-label{font-size:10.5px;line-height:16px;color:var(--vw-ink-4);letter-spacing:.08em}
.vw-rail-add{display:grid;place-items:center;width:24px;height:24px;border-radius:7px;color:var(--vw-ink-4)}
.vw-rail-add:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-watch-all{display:flex;align-items:center;justify-content:space-between;width:100%;height:36px;padding:0 10px;border-radius:10px;color:var(--vw-ink-3);font-size:13px;transition:background .15s,color .15s}
.vw-watch-all:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-watch-all.vw-on{background:var(--vw-active);color:var(--vw-ink)}
.vw-watch-card{position:relative;margin-top:4px;border-radius:13px;transition:background .16s}
.vw-watch-card:hover{background:var(--vw-hover)}
.vw-watch-card.vw-on{background:linear-gradient(180deg,var(--vw-active),var(--vw-hover));box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-watch-card.vw-on::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:2px;border-radius:2px;background:var(--vw-ink)}
.vw-watch-main{display:flex;flex-direction:column;align-items:stretch;width:100%;padding:11px 30px 10px 11px;border-radius:13px;text-align:left}
.vw-watch-name{font-size:13px;font-weight:500;line-height:19px;color:var(--vw-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-watch-kw{margin-top:3px;font-size:11px;line-height:16px;color:var(--vw-ink-4);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-watch-rules{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:7px;font-size:10.5px;line-height:15px;color:var(--vw-ink-3);font-variant-numeric:tabular-nums}
.vw-watch-rules span+span::before{content:"·";margin:0 4px;color:var(--vw-ink-4)}
.vw-watch-foot{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:10.5px;line-height:15px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-watch-foot b{font-weight:500;color:var(--vw-hot)}
.vw-watch-gear{position:absolute;right:6px;top:8px;display:grid;place-items:center;width:24px;height:24px;border-radius:7px;color:var(--vw-ink-4);opacity:0;transition:opacity .15s,background .15s}
.vw-watch-card:hover .vw-watch-gear,.vw-watch-gear:focus-visible{opacity:1}
.vw-watch-gear:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-rail-divider{height:1px;background:var(--vw-line);margin:14px 8px}
.vw-platform-row{display:flex;align-items:center;gap:8px;width:100%;height:32px;padding:0 9px;border-radius:9px;font-size:12px;color:var(--vw-ink-3)}
.vw-platform-row:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-platform-row i{flex:none;width:6px;height:6px;border-radius:50%;background:var(--vw-line-strong)}
.vw-platform-row.vw-on i{background:var(--vw-ok)}
.vw-platform-row em{margin-left:auto;flex:none;white-space:nowrap;padding:0 5px;border-radius:5px;background:var(--vw-hover);color:var(--vw-ink-4);font-size:9.5px;line-height:16px;font-style:normal}
.vw-rail-foot{margin-top:auto;padding:16px 9px 0;font-size:10px;line-height:16px;color:var(--vw-ink-4)}
.vw-rail-foot p{display:flex;align-items:center;gap:6px}
.vw-rail-foot i{flex:none;width:5px;height:5px;border-radius:50%;background:currentColor}
.vw-ok-line i{background:var(--vw-ok)}
.vw-asr-line{color:var(--vw-ink-4)}
.vw-asr-line i{background:var(--vw-line-strong)}

.vw-main{flex:1;min-width:0;display:flex;flex-direction:column;padding:0 26px 72px 24px;border-left:.5px solid var(--vw-line);overflow:auto;scrollbar-width:thin}
.vw-main>*{flex-shrink:0}
.vw-head{display:flex;align-items:flex-end;gap:24px;padding:6px 0 18px}
.vw-head-main{flex:1;min-width:0}
.vw-overline{display:flex;align-items:center;gap:7px;font-size:10.5px;line-height:16px;color:var(--vw-ink-4);letter-spacing:.09em;white-space:nowrap;overflow:hidden}
.vw-sep{flex:none;width:3px;height:3px;border-radius:50%;background:var(--vw-ink-4)}
.vw-head h1{margin-top:5px;font-size:34px;line-height:42px;font-weight:300;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-sub{margin-top:4px;font-size:12.5px;line-height:19px;color:var(--vw-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-stats{display:flex;flex-wrap:wrap;gap:6px 30px;flex:none;padding-bottom:2px}
.vw-stats div{display:flex;flex-direction:column;gap:1px}
.vw-stats dt{font-size:10.5px;line-height:15px;color:var(--vw-ink-4)}
.vw-stats dd{font-family:var(--vw-serif);font-style:italic;font-size:25px;line-height:29px;font-variant-numeric:tabular-nums;white-space:nowrap}
.vw-stats dd small,.vw-metrics dd small{margin-left:2px;font-family:var(--dsw-font-family);font-style:normal;font-size:12px;opacity:.6}
.vw-stats dd small.vw-delta{margin-left:5px;font-size:10.5px;opacity:1}
.vw-progress-strip{height:2px;margin:-8px 0 14px;border-radius:2px;background:var(--vw-hover);overflow:hidden}
.vw-progress-strip i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,var(--vw-hot),color-mix(in srgb,var(--vw-hot) 40%,var(--vw-ink)));transition:width .4s var(--vw-ease)}
.vw-main>.vw-note{margin:-6px 0 12px}
.vw-filters{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:10px}
.vw-searchbox{flex:1;min-width:190px;max-width:320px;display:flex;align-items:center;gap:8px;height:36px;padding:0 11px;border-radius:11px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-4);transition:box-shadow .2s var(--vw-ease)}
.vw-searchbox:focus-within{box-shadow:inset 0 0 0 1px var(--vw-ink-3)}
.vw-search{flex:1;min-width:0;height:100%;border:0;outline:0;background:none;color:var(--vw-ink);font-size:12.5px}
.vw-search::placeholder{color:var(--vw-ink-4)}
.vw-seg{display:flex;flex-wrap:wrap;gap:2px;align-self:flex-start;width:fit-content;max-width:100%;min-width:0;padding:3px;border-radius:11px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-seg button{height:28px;padding:0 11px;border-radius:8px;color:var(--vw-ink-3);font-size:12px;transition:background .16s,color .16s}
.vw-seg button:hover{color:var(--vw-ink)}
.vw-seg button[aria-pressed=true]{background:var(--vw-layer-3);color:var(--vw-ink);box-shadow:var(--dsw-elevation-soft)}
.vw-select{position:relative;display:inline-flex;align-items:center}
.vw-select select{appearance:none;-webkit-appearance:none;height:36px;padding:0 29px 0 11px;border:0;border-radius:11px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-2);font-size:12.5px;outline:0;cursor:pointer}
.vw-select svg{position:absolute;right:9px;color:var(--vw-ink-4);pointer-events:none}
.vw-toggle{display:inline-flex;align-items:center;gap:7px;color:var(--vw-ink-3);font-size:12.5px;white-space:nowrap;cursor:pointer}
.vw-toggle input{width:15px;height:15px;margin:0;accent-color:var(--vw-primary)}
.vw-switchy{position:relative;font-size:12px;user-select:none}
.vw-switchy input{position:absolute;opacity:0;width:28px;height:16px;margin:0}
.vw-switchy i,.vw-switch{position:relative;flex:none;width:28px;height:16px;border-radius:999px;background:var(--vw-layer-3);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:background .18s}
.vw-switchy i::after,.vw-switch::after{content:"";position:absolute;left:2px;top:2px;width:12px;height:12px;border-radius:50%;background:var(--vw-ink-3);transition:transform .2s var(--vw-ease),background .18s}
.vw-switchy input:checked+i,.vw-fx[data-on=true] .vw-switch{background:var(--vw-primary)}
.vw-switchy input:checked+i::after,.vw-fx[data-on=true] .vw-switch::after{transform:translateX(12px);background:var(--vw-on-primary)}
.vw-switchy input:focus-visible+i{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-square{width:36px;height:36px;border-radius:11px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3)}
.vw-chips{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;flex:none;margin-bottom:15px;min-height:26px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.vw-chips-label{flex:none;white-space:nowrap;margin-right:2px;font-size:10px;line-height:16px;color:var(--vw-ink-4);letter-spacing:.05em}
.vw-root .vw-chip{flex:none;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3);font-size:11.5px;line-height:24px;transition:background .15s,color .15s,box-shadow .15s}
.vw-root .vw-chip span{font-size:10.5px;opacity:.5;font-variant-numeric:tabular-nums}
.vw-root .vw-chip:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-root .vw-chip[data-state=include]{background:var(--vw-primary);color:var(--vw-on-primary);box-shadow:none}
.vw-root .vw-chip[data-state=exclude]{color:var(--vw-error);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-error) 42%,transparent);text-decoration:line-through}
.vw-root .vw-chip.vw-chip-creator{background:color-mix(in srgb,var(--vw-accent) 12%,transparent);color:var(--vw-accent);box-shadow:none}
.vw-banner{display:flex;align-items:center;gap:11px;margin:0 0 14px;padding:11px 13px;border-radius:12px;background:color-mix(in srgb,var(--vw-error) 8%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-error) 28%,transparent);color:var(--vw-ink-2);font-size:12.5px}
.vw-banner>svg{flex:none;color:var(--vw-error)}
.vw-banner span{flex:1}
.vw-banner .vw-primary{height:30px;font-size:12px;border-radius:999px}
.vw-main>.vw-error{margin-bottom:14px}

.vw-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;align-items:start}
.vw-card{position:relative;display:flex;flex-direction:column;border-radius:var(--vw-r-xl);background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line),var(--dsw-elevation-soft);overflow:hidden;transition:transform .3s var(--vw-ease),box-shadow .3s var(--vw-ease)}
.vw-card:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),var(--dsw-elevation-prominent)}
.vw-card.vw-on{box-shadow:inset 0 0 0 1.5px var(--vw-ink),var(--dsw-elevation-prominent)}
.vw-card.vw-open{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-cover{position:relative;display:block;margin:6px 6px 0;padding:0;border-radius:15px;overflow:hidden;aspect-ratio:16/9;background:var(--vw-card);line-height:0}
.vw-cover img{width:100%;height:100%;object-fit:cover;transition:transform .6s var(--vw-ease)}
.vw-card:hover .vw-cover img{transform:scale(1.025)}
.vw-cover::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vw-on-media) 7%,transparent);background:linear-gradient(180deg,color-mix(in srgb,var(--vw-media) 16%,transparent),transparent 30%,transparent 72%,color-mix(in srgb,var(--vw-media) 24%,transparent))}
.vw-cover-fallback{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:var(--vw-ink-4);background:radial-gradient(120% 120% at 18% 0%,color-mix(in srgb,var(--vw-accent) 16%,transparent),transparent 70%)}
.vw-badges{position:absolute;left:8px;top:8px;z-index:2;display:flex;gap:5px;line-height:20px}
.vw-badges span{height:20px;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(10px) saturate(140%);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 16%,transparent);color:color-mix(in srgb,var(--vw-on-media) 86%,transparent);font-size:10.5px}
.vw-badges .vw-badge-hot{color:color-mix(in srgb,var(--vw-hot) 55%,var(--vw-on-media));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-hot) 45%,transparent)}
.vw-badges .vw-badge-return{color:color-mix(in srgb,var(--vw-accent) 40%,var(--vw-on-media));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-accent) 40%,transparent)}
.vw-heat{position:absolute;left:8px;bottom:8px;z-index:2;display:inline-flex;align-items:baseline;gap:4px;height:20px;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(10px) saturate(140%);color:color-mix(in srgb,var(--vw-on-media) 74%,transparent);font-size:10.5px;line-height:20px}
.vw-heat b{font-weight:500;color:var(--vw-on-media);font-variant-numeric:tabular-nums}
.vw-time{position:absolute;right:8px;bottom:8px;z-index:2;height:20px;padding:0 7px;border-radius:6px;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(8px);color:var(--vw-on-media);font-size:10.5px;line-height:20px;font-variant-numeric:tabular-nums}
.vw-check{position:absolute;right:14px;top:14px;z-index:3;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 26%,transparent);color:transparent;opacity:0;transform:scale(.9);transition:opacity .16s,transform .16s var(--vw-ease)}
.vw-card:hover .vw-check,.vw-card.vw-on .vw-check,.vw-check:focus-within{opacity:1;transform:none}
.vw-check input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.vw-check:has(input:checked){background:var(--vw-primary);color:var(--vw-on-primary);box-shadow:none}
.vw-check:focus-within{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-card-body{display:flex;flex-direction:column;padding:10px 13px 11px;min-width:0}
.vw-card h3{margin:0;font-size:13px;line-height:19px;font-weight:500}
.vw-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding:0;color:var(--vw-ink)}
.vw-title:hover{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--vw-line-strong)}
.vw-up{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;line-height:17px;color:var(--vw-ink-4);min-width:0}
.vw-up span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--vw-ink-3)}
.vw-dot{flex:none;width:3px;height:3px;border-radius:50%;background:var(--vw-ink-4)}
.vw-figures{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:7px}
.vw-ratio{display:flex;flex-direction:column;flex:none}
.vw-ratio-label{font-size:9.5px;line-height:13px;color:var(--vw-ink-4);letter-spacing:.03em}
.vw-ratio b{font-family:var(--vw-serif);font-style:italic;font-size:24px;line-height:27px;font-weight:400;font-variant-numeric:tabular-nums}
.vw-pace{display:flex;flex-direction:column;align-items:flex-end;font-size:10.5px;line-height:15px;color:var(--vw-ink-4);text-align:right;font-variant-numeric:tabular-nums}
.vw-pace-play{color:var(--vw-ink-3)}
.vw-pace>span+span>span+span::before{content:" · "}
.vw-observed{color:var(--vw-ok)}
.vw-window{margin-left:3px;font-size:9px;font-style:normal;opacity:.72}
.vw-rank{font-variant-numeric:tabular-nums}
.vw-pace>span.vw-rank::before{content:" · "}
.vw-rank small{margin-left:3px;font-style:normal}
.vw-rise{color:var(--vw-ok)}
.vw-fall{color:var(--vw-hot)}
.vw-tags{display:flex;gap:8px;max-height:16px;margin-top:6px;overflow:hidden;white-space:nowrap;color:var(--vw-ink-4);font-size:10.5px;line-height:16px}
.vw-tags span{flex:none}
.vw-tags span::before{content:"#";opacity:.6;margin-right:1px}
.vw-card-actions{display:flex;align-items:center;gap:2px;margin-top:9px;padding-top:8px;border-top:.5px solid var(--vw-line)}
.vw-card-actions .vw-ghost{height:27px;padding:0 7px;border-radius:8px;font-size:11.5px}
.vw-link{display:grid;place-items:center;width:28px;height:27px;margin-left:auto;border-radius:8px;color:var(--vw-ink-4)}
.vw-link:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-sk-card{display:flex;flex-direction:column;height:320px;padding:6px;border-radius:var(--vw-r-xl);background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-sk-card i{display:block;border-radius:8px;background:linear-gradient(90deg,var(--vw-hover),var(--vw-active),var(--vw-hover));background-size:200% 100%;animation:vw-shimmer 1.4s linear infinite}
.vw-sk-a{aspect-ratio:16/9;border-radius:15px!important}
.vw-sk-b{height:12px;width:86%;margin:13px 8px 0}
.vw-sk-c{height:12px;width:58%;margin:8px 8px 0}
.vw-sk-d{height:28px;width:42%;margin:13px 8px 0}
.vw-empty-frame{display:grid;place-items:center;width:64px;height:46px;border-radius:10px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3)}
.vw-empty{border:.5px dashed var(--vw-line-strong);border-radius:18px;margin:0}
.vw-empty-actions{display:flex;gap:8px}
.vw-empty-text{display:flex;flex-direction:column;align-items:center;gap:10px}
.vw-selbar{position:absolute;z-index:30;left:50%;bottom:18px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;height:44px;max-width:calc(100% - 24px);padding:0 8px 0 16px;border-radius:999px;background:var(--vw-glass);backdrop-filter:blur(24px) saturate(150%);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),var(--dsw-elevation-prominent);white-space:nowrap;animation:vw-rise .28s var(--vw-ease) both}
.vw-selbar b{font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}
.vw-sep-v{width:1px;height:20px;background:var(--vw-line-strong)}
.vw-selbar .vw-primary{height:30px;padding:0 12px;border-radius:999px;font-size:12px}
.vw-selbar .vw-ghost{height:30px;font-size:12px}
.vw-selbar .vw-icon{width:30px;height:30px;border-radius:50%}
.vw-toast{bottom:76px}

.vw-sheet-scrim{position:absolute;left:0;right:0;bottom:0;top:max(48px,var(--dsh-frame-top-clearance,48px));z-index:35;background:var(--dsw-alias-bg-mask-1);animation:vw-fade .3s both}
.vw-sheet{position:absolute;z-index:36;top:max(48px,var(--dsh-frame-top-clearance,48px));right:0;bottom:0;width:var(--vw-sheet-w,432px);max-width:100%;display:flex;flex-direction:column;container:sheet/inline-size;background:color-mix(in srgb,var(--vw-layer-1) 93%,transparent);backdrop-filter:blur(30px) saturate(150%);border-left:.5px solid var(--vw-line-strong);box-shadow:var(--dsw-elevation-prominent);animation:vw-sheet-in .36s var(--vw-ease) both;outline:none}
.vw-sheet.vw-snap{transition:width .26s var(--vw-ease)}
.vw-sheet.vw-swap{animation:none}
.vw-root .vw-sheet:focus-visible{outline:none}
.vw-sheet.vw-swap>*{animation:vw-fade .2s var(--vw-ease) both}
.vw-root[data-push=true] .vw-sheet{background:var(--vw-layer-1);backdrop-filter:none;box-shadow:none}
.vw-root[data-push=true] .vw-selbar,.vw-root[data-push=true] .vw-toast{left:calc((100% - var(--vw-push)) / 2)}
.vw-root[data-narrow=true] .vw-sheet{left:0;width:100%;border-left:0}
.vw-sheet-resizer{position:absolute;z-index:6;left:-6px;top:0;bottom:0;width:12px;cursor:col-resize;touch-action:none;outline:none}
.vw-sheet-resizer::after{content:"";position:absolute;left:5px;top:0;bottom:0;width:2px;background:var(--vw-accent);opacity:0;transition:opacity .16s}
.vw-sheet-resizer::before{content:"";position:absolute;left:3px;top:50%;width:6px;height:36px;margin-top:-18px;border-radius:3px;background:var(--vw-ink-4);box-shadow:0 0 0 2px var(--vw-layer-1);opacity:0;transition:opacity .16s,background .16s}
.vw-sheet-resizer:hover::before,.vw-sheet-resizer:hover::after,.vw-sheet-resizer:focus-visible::before,.vw-sheet-resizer:focus-visible::after,body.vw-resizing .vw-sheet-resizer::before,body.vw-resizing .vw-sheet-resizer::after{opacity:1}
.vw-sheet-resizer:focus-visible::before,body.vw-resizing .vw-sheet-resizer::before{background:var(--vw-accent)}
body.vw-resizing,body.vw-resizing *{cursor:col-resize!important;user-select:none!important}
body.vw-resizing iframe,body.vw-resizing video{pointer-events:none}
.vw-sheet-head{position:relative;flex:none}
.vw-sheet-cover{position:relative;width:min(100%,calc(max(200px,100vh - 400px) * 16 / 9));aspect-ratio:16/9;margin:0 auto;overflow:hidden;background:var(--vw-media)}
.vw-sheet-cover>img{width:100%;height:100%;object-fit:cover;transition:transform .4s var(--vw-ease)}
.vw-sheet-cover:hover>img{transform:scale(1.02)}
.vw-sheet-cover::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,color-mix(in srgb,var(--vw-media) 32%,transparent),transparent 34%,transparent 78%,color-mix(in srgb,var(--vw-media) 30%,transparent))}
.vw-sheet-cover[data-playing=true]::after{display:none}
.vw-sheet-cover .vw-time{right:12px;bottom:12px}
.vw-sheet-play{position:absolute;left:50%;top:50%;z-index:2;transform:translate(-50%,-50%);display:grid;place-items:center;width:44px;height:44px;padding:0 0 0 2px;border-radius:50%;background:color-mix(in srgb,var(--vw-media) 46%,transparent);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 30%,transparent);color:var(--vw-on-media)!important;transition:background .18s,transform .22s var(--vw-ease)}
.vw-sheet-play:hover{background:color-mix(in srgb,var(--vw-on-media) 20%,transparent);transform:translate(-50%,-50%) scale(1.05)}
.vw-pl-tip{position:absolute;left:12px;bottom:10px;z-index:2;display:inline-flex;align-items:center;gap:5px;height:22px;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--vw-media) 50%,transparent);backdrop-filter:blur(8px);color:color-mix(in srgb,var(--vw-on-media) 72%,transparent);font-size:9.5px;line-height:22px}
.vw-sheet-frame{position:absolute;inset:0;z-index:3;background:var(--vw-media)}
.vw-sheet-frame :is(iframe,video){display:block;width:100%;height:100%;border:0;object-fit:contain;background:var(--vw-media)}
.vw-sheet-close{position:absolute;right:12px;top:12px;z-index:4;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:color-mix(in srgb,var(--vw-media) 55%,transparent);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 18%,transparent);color:var(--vw-on-media)!important}
.vw-sheet-close:hover{background:color-mix(in srgb,var(--vw-on-media) 18%,transparent)}
.vw-sheet-title{padding:14px 20px 0}
.vw-sheet-title h2{font-size:17px;line-height:25px;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vw-sheet-by{display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;line-height:17px;color:var(--vw-ink-3);min-width:0}
.vw-sheet-by>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-sheet-by a{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex:none;color:var(--vw-ink-4);font-size:10.5px;text-decoration:none}
.vw-sheet-by a:hover{color:var(--vw-ink)}
.vw-sheet-body{flex:1;min-height:0;overflow:auto;padding:16px 20px 18px;scrollbar-width:thin}
.vw-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;border-radius:12px;overflow:hidden;background:var(--vw-line);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-metrics div{padding:9px 10px;background:var(--vw-layer-1)}
.vw-metrics dt{font-size:9.5px;line-height:13px;color:var(--vw-ink-4)}
.vw-metrics dd{font-family:var(--vw-serif);font-style:italic;font-size:18px;line-height:22px;font-variant-numeric:tabular-nums;white-space:nowrap}
.vw-metrics dd small{font-size:9.5px;color:var(--vw-ink-4);opacity:1}
.vw-metrics-note{margin-top:6px;font-size:10px;line-height:15px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-metrics-note b{font-weight:400;color:var(--vw-ink-3)}
.vw-metrics-note small{margin-left:3px;font-size:9.5px;font-style:normal}
.vw-heat-total{font-family:var(--vw-serif);font-style:italic;font-size:15px;line-height:15px;color:var(--vw-ink-2);font-variant-numeric:tabular-nums}
.vw-heat-rows{display:grid;gap:6px}
.vw-heat-row{display:grid;grid-template-columns:46px minmax(0,1fr) 30px;align-items:center;gap:8px;font-size:10px;line-height:13px;color:var(--vw-ink-4)}
.vw-heat-row i{position:relative;height:4px;border-radius:2px;background:var(--vw-line);overflow:hidden}
.vw-heat-row em{position:absolute;top:0;bottom:0;left:0;border-radius:2px;background:color-mix(in srgb,var(--vw-accent) 52%,transparent)}
.vw-heat-row b{text-align:right;font-weight:400;color:var(--vw-ink-3);font-variant-numeric:tabular-nums}
.vw-section{margin-top:18px}
.vw-section-head{display:flex;align-items:center;gap:8px;margin-bottom:7px}
.vw-section-head b{font-size:10px;line-height:15px;color:var(--vw-ink-4);letter-spacing:.08em;font-weight:500}
.vw-basis{margin-left:auto;padding:0 6px;border-radius:4px;background:var(--vw-hover);color:var(--vw-ink-4);font-size:9.5px;line-height:15px}
.vw-basis-sub{color:var(--vw-accent)}
.vw-sheet-summary{font-size:12.5px;line-height:21px;color:var(--vw-ink-2)}
.vw-sheet-empty{display:flex;align-items:center;gap:12px;padding:12px;border:.5px dashed var(--vw-line-strong);border-radius:12px}
.vw-sheet-empty p{flex:1;font-size:11.5px;line-height:17px;color:var(--vw-ink-4)}
.vw-points{display:flex;flex-direction:column;gap:7px}
.vw-points li{display:flex;gap:9px;font-size:11.5px;line-height:18px;color:var(--vw-ink-2)}
.vw-no{flex:none;width:16px;font-family:var(--vw-serif);font-style:italic;font-size:12px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-pt-time{display:inline-block;margin-right:6px;padding:0 5px;border-radius:4px;background:var(--vw-hover);color:var(--vw-accent);font-size:10px;line-height:16px;font-variant-numeric:tabular-nums;vertical-align:1px}
.vw-visual{font-size:11.5px;line-height:19px;color:var(--vw-ink-2)}
.vw-official summary{display:flex;align-items:center;gap:6px;cursor:pointer;list-style:none;font-size:11px}
.vw-official summary::-webkit-details-marker{display:none}
.vw-official summary b{font-size:10px;line-height:15px;color:var(--vw-ink-4);letter-spacing:.08em;font-weight:500}
.vw-official summary::after{content:'';width:5px;height:5px;margin-top:-2px;border-right:1.2px solid var(--vw-ink-4);border-bottom:1.2px solid var(--vw-ink-4);transform:rotate(45deg);transition:transform .2s var(--vw-ease)}
.vw-official[open] summary::after{margin-top:2px;transform:rotate(-135deg)}
.vw-official p,.vw-official li{margin-top:8px;font-size:11.5px;line-height:19px;color:var(--vw-ink-3)}
.vw-official ol{display:flex;flex-direction:column}
.vw-angle{padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--vw-hot) 8%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-hot) 20%,transparent);color:color-mix(in srgb,var(--vw-hot) 45%,var(--vw-ink));font-size:11.5px;line-height:19px}
.vw-sheet-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:14px}
.vw-sheet-tags span{height:22px;padding:0 8px;border-radius:5px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:10px;line-height:22px}
.vw-sheet-tags span::before{content:"#";opacity:.45;margin-right:1px}
.vw-sheet-actions{flex:none;display:flex;gap:7px;padding:12px 20px 14px;border-top:.5px solid var(--vw-line);background:color-mix(in srgb,var(--vw-layer-1) 70%,transparent)}
.vw-sheet-actions .vw-primary{flex:1;height:38px;border-radius:11px}
.vw-sheet-actions .vw-ghost{height:38px;border-radius:11px}
.vw-sheet-actions .vw-icon{width:38px;height:38px;border-radius:11px}
@container sheet (min-width:540px){
.vw-sheet-title{padding:16px 24px 0}
.vw-sheet-title h2{font-size:19px;line-height:27px}
.vw-sheet-body{padding:18px 24px 20px}
.vw-sheet-actions{padding:12px 24px 14px}
.vw-sheet-actions .vw-primary{flex:0 1 260px}
.vw-sheet-actions .vw-icon{margin-left:auto}
.vw-metrics dd{font-size:20px;line-height:24px}
.vw-sheet-summary{font-size:13px;line-height:22px}
.vw-points{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px}
}
@container sheet (min-width:780px){
.vw-sheet-body.vw-split{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);column-gap:30px;align-items:start}
.vw-split .vw-sb-main,.vw-split .vw-sb-side{min-width:0}
.vw-split .vw-sb-side>.vw-section:first-child{margin-top:0}
.vw-split .vw-metrics dd{font-size:17px;line-height:21px;white-space:normal;word-break:break-word}
.vw-split .vw-metrics dd small{display:block;margin:1px 0 0}
.vw-split .vw-points{grid-template-columns:1fr;gap:7px}
.vw-split .vw-sheet-summary{font-size:12.5px;line-height:21px}
}

.vw-library{display:grid;grid-template-columns:minmax(0,1fr) 248px;gap:26px;align-items:start;min-height:100%;padding:6px 26px 32px}
.vw-lib-head{display:flex;align-items:flex-end;gap:24px;padding:0 0 14px}
.vw-lib-head h1{font-size:30px;line-height:38px;font-weight:300;letter-spacing:-.02em}
.vw-lib-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:18px}
.vw-lib-tools .vw-searchbox{flex:0 1 260px;height:34px}
.vw-lib-tools .vw-ghost{height:32px;font-size:12px}
.vw-warn-line{margin:-8px 0 14px;color:var(--vw-hot)}
.vw-lib-group+.vw-lib-group{margin-top:22px}
.vw-lib-group-label{display:flex;align-items:center;justify-content:space-between;padding:0 1px 9px;font-size:10.5px;line-height:15px;font-weight:400;color:var(--vw-ink-4);letter-spacing:.08em}
.vw-lib-group-label em{font-style:normal;letter-spacing:0;font-variant-numeric:tabular-nums}
.vw-asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(172px,196px));gap:12px}
.vw-asset{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;padding:7px;border-radius:13px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:box-shadow .16s,background .16s,transform .22s var(--vw-ease)}
.vw-asset:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-asset:has(.vw-asset-main:focus-visible){box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-asset[data-status=failed],.vw-asset[data-status=interrupted],.vw-asset[data-status=cancelled]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vw-error) 45%,transparent)}
.vw-asset-main{display:flex;flex-direction:column;gap:8px;min-width:0;padding:0;text-align:left;outline:none}
button.vw-asset-main:active{transform:scale(.99)}
.vw-thumb{position:relative;display:block;flex:none;aspect-ratio:16/9;border-radius:9px;overflow:hidden;background:var(--vw-media)}
.vw-thumb img{width:100%;height:100%;object-fit:cover}
.vw-type{position:absolute;left:6px;top:6px;height:18px;padding:0 6px;border-radius:5px;background:color-mix(in srgb,var(--vw-media) 60%,transparent);backdrop-filter:blur(8px);color:color-mix(in srgb,var(--vw-on-media) 85%,transparent);font-size:9px;line-height:18px}
.vw-type-raw{color:color-mix(in srgb,var(--vw-accent) 60%,var(--vw-on-media))}
.vw-mini{position:absolute;right:5px;bottom:5px;padding:0 4px;border-radius:4px;background:color-mix(in srgb,var(--vw-media) 62%,transparent);color:var(--vw-on-media);font-size:9px;line-height:14px;font-variant-numeric:tabular-nums}
.vw-feed{position:absolute;right:5px;top:5px;height:18px;padding:0 6px;border-radius:5px;background:color-mix(in srgb,var(--vw-media) 66%,transparent);color:var(--vw-on-media);font-size:9px;line-height:18px;font-variant-numeric:tabular-nums}
.vw-feed-q{background:color-mix(in srgb,var(--vw-on-media) 20%,transparent)}
.vw-feed-bad{background:color-mix(in srgb,var(--vw-error) 86%,transparent)}
.vw-asset-info{display:flex;flex-direction:column;gap:3px;min-width:0;padding:0 2px 2px}
.vw-asset-info b{font-size:12px;line-height:17px;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vw-m{font-size:10px;line-height:14px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-warn{color:var(--vw-error)}
.vw-asset-prog{display:flex;align-items:center;gap:7px;margin:0 2px 1px}
.vw-asset-prog>i{flex:1;height:3px;border-radius:3px;background:var(--vw-active);overflow:hidden}
.vw-asset-prog>i b{display:block;height:100%;border-radius:3px;background:var(--vw-ink);transition:width .3s linear}
.vw-asset-act{display:grid;place-items:center;width:22px;height:22px;border-radius:6px;color:var(--vw-ink-4)}
.vw-asset-act:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-asset-retry{height:24px!important;padding:0 8px!important;font-size:11px!important;color:var(--vw-error)!important}
.vw-lib-rail{position:sticky;top:8px;display:flex;flex-direction:column;gap:18px;padding-left:20px;border-left:.5px solid var(--vw-line)}
.vw-rail-block{display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.vw-rail-h{font-size:10px;line-height:15px;color:var(--vw-ink-4);letter-spacing:.08em}
.vw-rail-kv{display:flex;gap:18px;width:100%}
.vw-rail-kv dt{font-size:9.5px;line-height:14px;color:var(--vw-ink-4)}
.vw-rail-kv dd{font-family:var(--vw-serif);font-style:italic;font-size:17px;line-height:21px;font-variant-numeric:tabular-nums;white-space:nowrap}
.vw-rail-path{max-width:100%;font-size:10px;line-height:15px;color:var(--vw-ink-4);word-break:break-all}
.vw-lib-rail .vw-ghost{height:28px;padding:0 9px;font-size:11px}
.vw-rail-item{display:flex;gap:8px;width:100%;padding:4px;border-radius:8px;text-align:left}
.vw-rail-item:hover{background:var(--vw-hover)}
.vw-rail-item .vw-thumb{width:52px;height:30px;aspect-ratio:auto;border-radius:5px}
.vw-rail-x{display:flex;flex-direction:column;gap:1px;min-width:0}
.vw-rail-x b{font-size:10.5px;line-height:15px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-rail-x span{font-size:9px;line-height:13px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}

.vw-topics{display:grid;gap:14px;min-height:100%;padding:6px 26px 32px;align-content:start}
.vw-topics-head{display:flex;align-items:flex-end;gap:24px;padding:0 0 4px}
.vw-topics-head h1{margin-top:5px;font-size:30px;line-height:38px;font-weight:300;letter-spacing:-.02em}
.vw-topics-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}
.vw-topics-tools .vw-topic-focus{flex:1 1 260px;max-width:none}
.vw-topics-tools .vw-topic-focus input{font-size:13px}
.vw-topics-tools .vw-ghost{height:32px;font-size:12px}
.vw-topics-body{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:18px;align-items:start}
.vw-cross{display:flex;flex-direction:column;gap:12px;padding:14px 16px 16px;border-radius:16px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-cross-head{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}
.vw-cross-title{display:grid;gap:2px;min-width:0}
.vw-cross-title h2{font-size:13.5px;line-height:20px;font-weight:500}
.vw-cross-form{display:flex;align-items:center;gap:8px;flex:1 1 340px;min-width:0}
.vw-cross-search{flex:1 1 auto;max-width:none;min-width:0;height:34px}
.vw-cross-search input{font-size:12.5px}
.vw-cross-lock{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;background:var(--vw-layer-1);color:var(--vw-ink-3);font-size:11.5px;line-height:17px}
.vw-cross-lock svg{flex:none;color:var(--vw-ink-4)}
.vw-cross-lock button{height:26px;padding:0 10px;font-size:11.5px}
.vw-cross-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}
.vw-cross-col{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px 12px 12px;border-radius:12px;background:var(--vw-layer-1)}
.vw-cross-col-head{display:flex;align-items:center;gap:8px;color:var(--vw-ink-2);font-size:11.5px;line-height:17px;letter-spacing:.02em}
.vw-cross-col-head small{flex:none;color:var(--vw-ink-4);font-size:10.5px;font-variant-numeric:tabular-nums}
.vw-cross-list{display:flex;flex-direction:column;gap:8px;min-width:0}
.vw-cross-list a{display:grid;grid-template-columns:78px minmax(0,1fr);gap:9px;align-items:start;min-width:0;padding:3px;border-radius:9px;color:inherit;transition:background .16s var(--vw-ease)}
.vw-cross-list a:hover{background:var(--vw-hover)}
.vw-cross-text{display:grid;gap:3px;min-width:0}
.vw-cross-thumb{position:relative;display:flex;align-items:center;justify-content:center;width:78px;aspect-ratio:16/9;border-radius:7px;overflow:hidden;background:var(--vw-active);color:color-mix(in srgb,var(--vw-ink-4) 78%,transparent)}
.vw-cross-thumb img{width:100%;height:100%;object-fit:cover}
.vw-cross-thumb-empty{background:radial-gradient(120% 120% at 20% 0%,color-mix(in srgb,var(--vw-accent) 18%,transparent),transparent 72%),var(--vw-active)}
.vw-cross-thumb-play{position:absolute;right:4px;bottom:4px;display:flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:color-mix(in srgb,var(--vw-media) 58%,transparent);color:var(--vw-on-media);opacity:0;transition:opacity .16s var(--vw-ease)}
.vw-cross-thumb-empty .vw-cross-thumb-play{display:none}
.vw-cross-list a:hover .vw-cross-thumb-play{opacity:1}
.vw-cross-list a:hover .vw-cross-item-title{color:var(--vw-accent)}
.vw-cross-item-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--vw-ink);font-size:12px;line-height:17px;word-break:break-word;transition:color .16s var(--vw-ease)}
.vw-cross-meta{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;color:var(--vw-ink-4);font-size:10.5px;line-height:15px;font-variant-numeric:tabular-nums}
.vw-cross-meta em{font-style:normal;color:var(--vw-ink-2)}
.vw-cross-meta i{font-style:normal}
.vw-cross-list small{overflow:hidden;color:var(--vw-ink-4);font-size:10px;line-height:14px;text-overflow:ellipsis;white-space:nowrap}
.vw-cross-empty{margin:2px 0 0;color:var(--vw-ink-4);font-size:11px;line-height:17px}
.vw-cross-skel{display:flex;flex-direction:column;gap:8px}
.vw-cross-skel i{height:11px;border-radius:4px;background:linear-gradient(90deg,var(--vw-hover) 25%,var(--vw-active) 50%,var(--vw-hover) 75%);background-size:200% 100%;animation:vw-shimmer 1.5s linear infinite}
.vw-cross-skel i:nth-child(2){width:76%}
.vw-cross-skel i:nth-child(3){width:52%}
.vw-monid{display:flex;flex-direction:column;gap:8px;padding:12px 14px 14px;border-radius:12px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-monid-on{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-ok) 45%,transparent)}
.vw-monid-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vw-monid-head h3{font-size:12.5px;line-height:18px;font-weight:500}
.vw-monid-link{display:inline-flex;align-items:center;gap:4px;color:var(--vw-accent);font-size:11px;line-height:16px}
.vw-monid-link:hover{text-decoration:underline}
.vw-monid-row{display:flex;align-items:center;gap:8px;min-width:0}
.vw-monid-row input{flex:1 1 auto;min-width:0;font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;letter-spacing:.01em}
.vw-monid-actions{display:flex;align-items:center;gap:8px;flex:none}
.vw-monid-actions button{height:34px;padding:0 12px;font-size:12px}
.vw-tag{flex:none;padding:1px 7px;border-radius:999px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:10.5px;line-height:16px;letter-spacing:.02em}
.vw-tag[data-on=true]{background:color-mix(in srgb,var(--vw-ok) 14%,transparent);color:var(--vw-ok)}
.vw-topic-list{display:flex;flex-direction:column;gap:12px;min-width:0}
.vw-topic-note{margin:0;padding:8px 0 8px 14px;border-left:2px solid var(--vw-accent);color:var(--vw-ink-2);font-size:12.5px;line-height:20px}
.vw-topic{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;padding:16px 18px 15px 12px;border-radius:14px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:box-shadow .16s}
.vw-topic:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-topic-no{padding-top:2px;color:var(--vw-ink-4);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;line-height:20px;font-variant-numeric:tabular-nums;letter-spacing:.04em;text-align:right}
.vw-topic-body{display:flex;flex-direction:column;gap:7px;min-width:0}
.vw-topic-title{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.vw-topic-title h3{flex:1 1 auto;min-width:0;font-size:15.5px;line-height:24px;font-weight:500;letter-spacing:-.01em}
.vw-topic-format{flex:none;padding:0 7px;border-radius:999px;background:color-mix(in srgb,var(--vw-accent) 10%,transparent);color:var(--vw-accent);font-size:10.5px;line-height:19px;white-space:nowrap}
.vw-topic-why{color:var(--vw-ink-2);font-size:12.5px;line-height:20px}
.vw-topic-evidence{display:flex;flex-wrap:wrap;gap:5px;margin-top:1px}
.vw-topic-ev{display:inline-flex;align-items:center;padding:0 8px;border-radius:7px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:10.5px;line-height:22px;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-topic-ev-open:hover{background:var(--vw-active);color:var(--vw-ink);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-topic-skel{display:flex;flex-direction:column;gap:8px;padding:16px 18px;border-radius:14px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-topic-skel i{height:11px;border-radius:4px;background:linear-gradient(90deg,var(--vw-hover) 25%,var(--vw-active) 50%,var(--vw-hover) 75%);background-size:200% 100%;animation:vw-shimmer 1.5s linear infinite}
.vw-topic-skel i:nth-child(1){width:46%;height:14px}
.vw-topic-skel i:nth-child(2){width:92%}
.vw-topic-skel i:nth-child(3){width:64%}
.vw-demand{position:sticky;top:8px;display:flex;flex-direction:column;gap:12px;min-width:0;padding:14px 16px 16px;border-radius:14px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-demand-head{font-size:13.5px;line-height:20px;font-weight:500}
.vw-demand-sub{margin-top:-8px;color:var(--vw-ink-4);font-size:10.5px;line-height:16px;font-variant-numeric:tabular-nums}
.vw-demand-group{display:flex;flex-direction:column;gap:6px;padding-top:10px;border-top:.5px solid var(--vw-line)}
.vw-demand-row{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.vw-demand-label{color:var(--vw-ink-2);font-size:11.5px;line-height:17px;letter-spacing:.03em}
.vw-demand-count{flex:none;color:var(--vw-ink-4);font-style:normal;font-size:10.5px;font-variant-numeric:tabular-nums}
.vw-demand-quotes{display:flex;flex-direction:column;gap:8px}
.vw-demand-quotes li{display:flex;flex-direction:column;gap:2px;min-width:0}
.vw-demand-text{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--vw-ink);font-size:12px;line-height:18px;word-break:break-word}
.vw-demand-quotes small{display:flex;gap:6px;min-width:0;color:var(--vw-ink-4);font-size:10px;line-height:15px;font-variant-numeric:tabular-nums}
.vw-demand-src{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-demand-empty{padding:14px 0 4px;color:var(--vw-ink-4);font-size:11.5px;line-height:18px}
.vw-demand-loading{display:flex;flex-direction:column;gap:8px;padding-top:4px}
.vw-demand-loading i{height:11px;border-radius:4px;background:linear-gradient(90deg,var(--vw-hover) 25%,var(--vw-active) 50%,var(--vw-hover) 75%);background-size:200% 100%;animation:vw-shimmer 1.5s linear infinite}
.vw-demand-loading i:nth-child(2){width:68%}
.vw-tc-center{display:flex;flex-direction:column;gap:12px;min-width:0}
.vw-tc-head{align-items:flex-start;gap:20px}
.vw-tc-sub{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vw-tc-pill{flex:none;padding:0 8px;border-radius:999px;background:color-mix(in srgb,var(--vw-accent) 10%,transparent);color:var(--vw-accent);font-size:10.5px;line-height:19px;font-style:normal;letter-spacing:.02em}
.vw-tc-pill[data-state=scanning]{background:color-mix(in srgb,var(--vw-hot) 12%,transparent);color:var(--vw-hot)}
.vw-tc-head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-left:auto;min-width:0}
.vw-tc-interval{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 4px 0 10px;border-radius:var(--vw-r-md);background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:11.5px;white-space:nowrap}
.vw-tc-interval select{height:24px;max-width:104px;padding:0 4px;border:0;border-radius:6px;background:var(--vw-hover);color:var(--vw-ink);font-size:11.5px;outline:0}
.vw-tc-interval select:focus-visible{outline:2px solid var(--vw-accent);outline-offset:1px}
.vw-tc-stamp{display:inline-flex;align-items:center;gap:8px;color:var(--vw-ink-4);font-size:10.5px;line-height:15px;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-tc-stamp em{font-style:normal;color:var(--vw-ink-4);opacity:.8}
.vw-tc-scan{height:32px;padding:0 16px;font-size:13px}
.vw-tc-lanes{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.vw-tc-lanes-label{flex:none;color:var(--vw-ink-4);font-size:10.5px;line-height:15px;letter-spacing:.04em}
.vw-tc-lane-list{display:flex;align-items:center;gap:4px 10px;flex-wrap:wrap;min-width:0;list-style:none}
.vw-tc-lane{display:inline-flex;align-items:center;gap:5px;min-width:0;color:var(--vw-ink-3);font-size:10.5px;line-height:15px;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-tc-lane::before{content:"";flex:none;width:5px;height:5px;border-radius:50%;background:color-mix(in srgb,var(--vw-ok) 72%,transparent)}
.vw-tc-lane b{color:var(--vw-ink-2);font-weight:500}
.vw-tc-lane[data-state=idle]::before{background:var(--vw-line-strong)}
.vw-tc-lane[data-state=empty]{color:var(--vw-ink-4)}
.vw-tc-lane[data-state=empty]::before{background:var(--vw-line-strong)}
.vw-tc-lane[data-state=off],.vw-tc-lane[data-state=off] b{color:var(--vw-ink-4)}
.vw-tc-lane[data-state=off]::before{background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-lane[data-state=key]::before,.vw-tc-lane[data-state=error]::before{background:var(--vw-hot)}
.vw-tc-lane[data-state=key] span,.vw-tc-lane[data-state=error] span{color:var(--vw-hot)}
.vw-tc-lane-toggle{display:inline-flex;align-items:center;gap:4px;flex:none;margin-left:auto;height:22px;padding:0 6px;border-radius:6px;color:var(--vw-ink-4);font-size:10.5px;line-height:15px;white-space:nowrap;transition:background .15s,color .15s}
.vw-tc-lane-toggle:hover{background:var(--vw-hover);color:var(--vw-ink-2)}
.vw-tc-lane-toggle[aria-expanded=true]{background:var(--vw-hover);color:var(--vw-ink)}
.vw-tc-lane-toggle svg{flex:none}
.vw-tc-lane-panel{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:4px 14px;padding:9px 11px 8px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-tc-lane-opt{display:flex;align-items:center;gap:7px;min-width:0;padding:4px 0;color:var(--vw-ink-2);font-size:11.5px;line-height:16px;cursor:pointer}
.vw-tc-lane-opt input{flex:none;width:14px;height:14px;margin:0;accent-color:var(--vw-accent);cursor:pointer}
.vw-tc-lane-opt input:disabled{cursor:not-allowed}
.vw-tc-lane-opt b{font-weight:500;white-space:nowrap}
.vw-tc-lane-opt-state{min-width:0;overflow:hidden;color:var(--vw-ink-4);font-size:10.5px;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-lane-opt[data-state=off] b{color:var(--vw-ink-4)}
.vw-tc-lane-opt[data-state=key] .vw-tc-lane-opt-state,.vw-tc-lane-opt[data-state=error] .vw-tc-lane-opt-state{color:var(--vw-hot)}
.vw-tc-lane-opt .vw-tc-link{margin-left:auto;font-size:10.5px}
.vw-tc-lane-panel-foot{grid-column:1/-1;margin:2px 0 0;color:var(--vw-ink-4);font-size:10.5px;line-height:15px}
.vw-tc-link{height:auto;padding:0;color:var(--vw-accent);font-size:10.5px;line-height:15px;text-decoration:underline;text-underline-offset:2px;white-space:nowrap}
.vw-tc-step{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--vw-ink-3);font-size:11px;line-height:16px;letter-spacing:.02em;white-space:nowrap}
.vw-tc-step i{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:color-mix(in srgb,var(--vw-accent) 14%,transparent);color:var(--vw-accent);font-family:var(--vw-serif);font-size:10px;font-style:italic;line-height:1}
.vw-tc-scope{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px 10px;min-width:0;padding:10px 12px 8px;border-radius:14px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-tc-scope .vw-tc-step{align-self:start;padding-top:6px}
.vw-tc-ask{display:flex;align-items:center;gap:8px;min-width:0}
.vw-tc-ask-main{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0;height:38px;padding:0 10px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:box-shadow .15s}
.vw-tc-ask-main:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-ask-main:focus-within{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-tc-ask-label{flex:none;color:var(--vw-ink-4);font-size:12px;white-space:nowrap}
.vw-tc-ask-main input{flex:1 1 auto;min-width:0;height:100%;padding:0;border:0;background:none;color:var(--vw-ink);font-size:13.5px;outline:0}
.vw-tc-ask-main input::placeholder{color:var(--vw-ink-4)}
.vw-tc-ask .vw-tc-scan{flex:none;height:38px;padding:0 18px;font-size:13px;border-radius:10px}
.vw-tc-ask-foot{grid-column:2;display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.vw-tc-more{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 2px;color:var(--vw-ink-4);font-size:11px;line-height:16px}
.vw-tc-more:hover{color:var(--vw-ink-2)}
.vw-tc-more svg{transition:transform .2s var(--vw-ease)}
.vw-tc-more[aria-expanded=true] svg{transform:rotate(180deg)}
.vw-tc-aside{color:var(--vw-ink-4);font-size:10.5px;line-height:15px}
.vw-tc-brief{grid-column:2;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:10px 12px;min-width:0;padding-top:2px}
.vw-tc-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.vw-tc-field>span{color:var(--vw-ink-4);font-size:10.5px;line-height:15px;letter-spacing:.04em}
.vw-tc-field input{width:100%;height:32px;padding:0 10px;border:0;border-radius:9px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink);font-size:12.5px;outline:0}
.vw-tc-field input:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-field input:focus{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-tc-hint{color:var(--vw-hot);font-size:10px;line-height:14px}
.vw-tc-board-head{display:flex;flex-direction:column;gap:6px;min-width:0}
.vw-tc-board-hint{color:var(--vw-ink-4);font-size:10.5px;line-height:15px}
.vw-tc-filters{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.vw-tc-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.vw-tc-chip-btn{height:27px;padding:0 11px;border-radius:999px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:11.5px;line-height:27px;white-space:nowrap;transition:background .15s,color .15s,box-shadow .15s}
.vw-tc-chip-btn:hover{color:var(--vw-ink);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-chip-btn[aria-pressed=true]{background:var(--vw-primary);box-shadow:none;color:var(--vw-on-primary)}
.vw-tc-current{flex:1 1 220px;min-width:0;overflow:hidden;color:var(--vw-ink-4);font-size:11px;line-height:16px;text-align:right;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,380px);gap:14px;align-items:start;min-width:0}
.vw-tc-list{display:flex;flex-direction:column;gap:8px;min-width:0}
.vw-tc-list-head{display:grid;grid-template-columns:24px 72px minmax(0,1fr) 52px 68px;gap:9px;padding:0 12px 0 8px;color:var(--vw-ink-4);font-size:10px;line-height:14px;letter-spacing:.06em}
.vw-tc-list-head span:nth-child(1){grid-column:3}
.vw-tc-list-head span:nth-child(2){text-align:right}
.vw-tc-list-head span:nth-child(3){text-align:center}
.vw-tc-row{display:grid;grid-template-columns:24px 72px minmax(0,1fr) 52px;gap:9px;width:100%;padding:10px 12px 10px 8px;border-radius:12px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);color:inherit;text-align:left;transition:background .16s,box-shadow .16s}
.vw-tc-row:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-row-on{background:color-mix(in srgb,var(--vw-accent) 6%,var(--vw-card));box-shadow:inset 2px 0 0 var(--vw-accent),inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-rank{align-self:center;color:var(--vw-ink-4);font-family:var(--vw-serif);font-size:18px;line-height:22px;font-style:italic;text-align:center;font-variant-numeric:tabular-nums}
.vw-tc-row-on .vw-tc-rank{color:var(--vw-accent)}
.vw-tc-thumb{position:relative;display:block;align-self:center;width:72px;aspect-ratio:16/9;border-radius:7px;overflow:hidden;background:var(--vw-active)}
.vw-tc-thumb .vw-cross-thumb{width:100%;height:100%;border-radius:0}
.vw-tc-thumb-empty{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:radial-gradient(120% 120% at 20% 0%,color-mix(in srgb,var(--vw-accent) 18%,transparent),transparent 72%),var(--vw-active);color:var(--vw-ink-3);font-family:var(--vw-serif);font-size:16px;font-style:italic}
.vw-tc-row-main{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0}
.vw-tc-row-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--vw-ink);font-size:13.5px;line-height:19px;font-weight:500;letter-spacing:-.01em;word-break:break-word}
.vw-tc-src-tag{display:inline-block;margin-right:6px;padding:0 5px;border-radius:4px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:9.5px;line-height:15px;font-style:normal;font-weight:400;letter-spacing:.02em;white-space:nowrap;vertical-align:1px}
.vw-tc-src-tag[data-src=x]{background:color-mix(in srgb,var(--vw-ink) 10%,transparent)}
.vw-tc-src-tag[data-src=youtube]{background:color-mix(in srgb,#e5342a 13%,transparent);color:color-mix(in srgb,#e5342a 82%,var(--vw-ink))}
.vw-tc-src-tag[data-src=tiktok]{background:color-mix(in srgb,#1fb9bd 13%,transparent);color:color-mix(in srgb,#1fb9bd 80%,var(--vw-ink))}
.vw-tc-src-tag[data-src=reddit]{background:color-mix(in srgb,#ff6a2b 13%,transparent);color:color-mix(in srgb,#ff6a2b 80%,var(--vw-ink))}
.vw-tc-heatbar{display:block;height:3px;border-radius:999px;background:var(--vw-active);overflow:hidden}
.vw-tc-heatbar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--vw-accent),var(--vw-hot));transition:width .3s var(--vw-ease)}
.vw-tc-tags{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.vw-tc-tag{max-width:100%;padding:0 7px;border-radius:6px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:10px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-tc-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--vw-ink-4);font-size:10.5px;line-height:15px;font-variant-numeric:tabular-nums}
.vw-tc-metric{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-dots{display:inline-flex;align-items:center;gap:3px}
.vw-tc-dot{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:4px;background:var(--vw-hover);color:var(--vw-ink-4);font-size:8.5px;line-height:1;font-style:normal}
.vw-tc-dot[data-on=true]{background:color-mix(in srgb,var(--vw-accent) 14%,transparent);color:var(--vw-accent)}
.vw-tc-heat{display:flex;flex-direction:column;align-items:flex-end;gap:0;min-width:52px}
.vw-tc-heat b{color:var(--vw-ink);font-size:17px;line-height:21px;font-weight:500;font-variant-numeric:tabular-nums}
.vw-tc-heat small{color:var(--vw-ink-4);font-size:9.5px;line-height:13px}
.vw-tc-detail{position:sticky;top:8px;display:flex;flex-direction:column;gap:12px;min-width:0;max-height:calc(100vh - 128px);overflow:auto;padding:14px 15px 12px;border-radius:14px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);scrollbar-width:thin}
.vw-tc-detail-empty{justify-content:center}
.vw-tc-detail-head{display:flex;flex-direction:column;gap:4px;min-width:0}
.vw-tc-detail-kicker{margin-right:6px;color:var(--vw-accent);font-family:var(--vw-serif);font-size:12px;line-height:16px;font-style:italic}
.vw-tc-detail-head h2{color:var(--vw-ink);font-size:16px;line-height:23px;font-weight:500;letter-spacing:-.01em;word-break:break-word}
.vw-tc-why{margin:0;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--vw-accent) 7%,transparent);color:var(--vw-ink-2);font-size:12px;line-height:19px}
.vw-tc-why b{margin-right:2px;color:var(--vw-accent);font-weight:500}
.vw-tc-take{display:flex;flex-direction:column;gap:5px;min-width:0}
.vw-tc-take small{color:var(--vw-ink-4);font-size:10px;line-height:14px}
.vw-tc-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.vw-tc-act{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:30px;min-width:0;padding:0 8px;border-radius:8px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-2);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:box-shadow .15s,color .15s,background .15s}
.vw-tc-act svg{flex:none}
.vw-tc-act:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink)}
.vw-tc-act-primary{background:var(--vw-primary);box-shadow:none;color:var(--vw-on-primary)}
.vw-tc-act-primary:hover{background:var(--vw-primary-hover);color:var(--vw-on-primary)}
.vw-tc-act:disabled{opacity:.55;cursor:default}
.vw-tc-sec{display:flex;flex-direction:column;gap:7px;min-width:0}
.vw-tc-sec>h3{display:flex;align-items:center;gap:6px;color:var(--vw-ink-2);font-size:11.5px;line-height:17px;font-weight:500;letter-spacing:.02em}
.vw-tc-sec>h3 em{color:var(--vw-ink-4);font-size:10px;font-style:normal;font-variant-numeric:tabular-nums}
.vw-tc-sec>h3::after{content:"";flex:1 1 auto;height:.5px;background:var(--vw-line)}
.vw-tc-reps{display:flex;flex-direction:column;gap:6px;min-width:0}
.vw-tc-rep{display:grid;grid-template-columns:58px minmax(0,1fr);gap:8px;align-items:start;min-width:0;padding:5px;border-radius:8px;color:inherit;overflow:hidden;transition:background .16s}
.vw-tc-rep:hover{background:var(--vw-hover)}
.vw-tc-rep[data-nothumb=true]{grid-template-columns:minmax(0,1fr);padding-left:8px;border-left:2px solid var(--vw-line)}
.vw-tc-rep[data-nothumb=true]:hover{border-left-color:var(--vw-accent)}
.vw-tc-rep .vw-cross-thumb{width:58px;max-width:100%;border-radius:6px}
.vw-tc-rep .vw-cross-thumb img{max-width:100%;object-fit:cover}
.vw-tc-rep-body{display:flex;flex-direction:column;gap:2px;min-width:0}
.vw-tc-rep-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--vw-ink);font-size:11.5px;line-height:16px;word-break:break-word}
.vw-tc-rep-author{overflow:hidden;color:var(--vw-ink-3);font-size:10px;line-height:14px;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-rep-meta{display:flex;gap:7px;flex-wrap:wrap;color:var(--vw-ink-4);font-size:10px;line-height:14px;font-variant-numeric:tabular-nums}
.vw-tc-rep-meta i{font-style:normal}
.vw-tc-rep-box{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;column-gap:4px;min-width:0;border-radius:8px}
.vw-tc-rep-box>.vw-tc-rep{grid-column:1;grid-row:1;min-width:0}
.vw-tc-break-btn{grid-column:2;grid-row:1;align-self:start;margin-top:3px;height:23px;padding:0 8px;border:0;border-radius:6px;background:transparent;box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-4);font-family:inherit;font-size:10.5px;line-height:23px;white-space:nowrap;cursor:pointer;transition:color .16s,background .16s,box-shadow .16s}
.vw-tc-rep-box[data-open=true]>.vw-tc-rep{background:var(--vw-hover)}
.vw-tc-break-btn:hover{color:var(--vw-ink);background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-accent)}
.vw-tc-break-btn[aria-expanded=true]{color:var(--vw-ink);background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-accent)}
.vw-tc-break-btn[data-state=running]{color:var(--vw-accent)}
.vw-tc-break-btn[data-state=failed]{color:var(--vw-hot)}
.vw-tc-break{grid-column:1/-1;grid-row:2;display:flex;flex-direction:column;gap:7px;margin:3px 0 4px;padding:9px 10px;border-radius:8px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);animation:vw-fade .18s ease}
.vw-tc-break[data-state=running]{flex-direction:row;align-items:center;gap:9px;min-height:26px}
.vw-tc-break-bar{flex:1 1 auto;height:3px;border-radius:2px;overflow:hidden;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--vw-accent) 70%,transparent),transparent) 0 0/45% 100% no-repeat,color-mix(in srgb,var(--vw-ink-4) 20%,transparent);animation:vw-shimmer 1.6s linear infinite}
.vw-tc-break-stage{display:flex;flex:0 0 auto;align-items:center;gap:6px;color:var(--vw-ink-3);font-size:10.5px;line-height:15px;letter-spacing:.02em;white-space:nowrap}
.vw-tc-break-stage i{flex:none;width:5px;height:5px;border-radius:50%;background:var(--vw-accent);animation:vw-pulse 1.4s ease-in-out infinite}
.vw-tc-break-note{margin:0;padding-left:8px;border-left:2px solid var(--vw-hot);color:color-mix(in srgb,var(--vw-hot) 70%,var(--vw-ink));font-size:10.5px;line-height:15px}
.vw-tc-break-hook{display:flex;flex-direction:column;gap:2px;margin:0;color:var(--vw-ink-2);font-size:11.5px;line-height:17px}
.vw-tc-break-hook b,.vw-tc-break-fact b{color:var(--vw-ink-4);font-size:10px;line-height:14px;font-weight:500;letter-spacing:.02em}
.vw-tc-break-fact{margin:0;color:var(--vw-ink-2);font-size:11.5px;line-height:17px}
.vw-tc-break-fact b{margin-right:6px}
.vw-tc-break-sec{display:flex;flex-direction:column;gap:4px;min-width:0}
.vw-tc-break-sec h4{margin:0;color:var(--vw-ink-4);font-size:10px;line-height:14px;font-weight:500;letter-spacing:.04em}
.vw-tc-break-steps,.vw-tc-break-peaks,.vw-tc-break-shoot{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.vw-tc-break-steps li,.vw-tc-break-peaks li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:7px;align-items:start;color:var(--vw-ink-2);font-size:11px;line-height:16px}
.vw-tc-break-steps time,.vw-tc-break-peaks time{color:var(--vw-accent);font-family:var(--vw-serif);font-size:10.5px;line-height:16px;font-variant-numeric:tabular-nums}
.vw-tc-break-steps b{display:block;color:var(--vw-ink);font-weight:500}
.vw-tc-break-steps em{display:block;color:var(--vw-ink-3);font-size:10.5px;line-height:15px;font-style:normal}
.vw-tc-break-shoot li{position:relative;padding-left:14px;color:var(--vw-ink-2);font-size:11px;line-height:16px}
.vw-tc-break-shoot li::before{content:counter(list-item);position:absolute;left:1px;color:var(--vw-ink-4);font-size:10px;font-variant-numeric:tabular-nums}
.vw-tc-break-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:2px}
.vw-tc-break-foot small{overflow:hidden;color:var(--vw-ink-4);font-size:9.5px;line-height:13px;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-break-act{align-self:flex-start;height:22px;padding:0 9px;border:0;border-radius:6px;background:transparent;box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-2);font-family:inherit;font-size:10.5px;line-height:22px;cursor:pointer;transition:color .16s,box-shadow .16s}
.vw-tc-break-act:hover{color:var(--vw-ink);box-shadow:inset 0 0 0 .5px var(--vw-accent)}
.vw-tc-angles{display:flex;flex-direction:column;gap:4px;padding-left:17px;list-style:decimal;color:var(--vw-ink-2);font-size:11.5px;line-height:17px}
.vw-tc-angles li{padding-left:1px;word-break:break-word}
.vw-tc-angles li::marker{color:var(--vw-accent);font-family:var(--vw-serif);font-style:italic}
.vw-tc-questions{display:flex;flex-direction:column;gap:5px;min-width:0}
.vw-tc-questions li{position:relative;padding-left:12px;color:var(--vw-ink-2);font-size:11.5px;line-height:17px;word-break:break-word}
.vw-tc-questions li::before{content:"?";position:absolute;left:0;top:0;color:var(--vw-ink-4);font-family:var(--vw-serif);font-size:11px}
.vw-tc-covers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-width:0}
.vw-tc-cover{display:flex;flex-direction:column;gap:3px;min-width:0;padding:4px;border-radius:8px;color:inherit;transition:background .16s}
.vw-tc-cover:hover{background:var(--vw-hover)}
.vw-tc-cover .vw-cross-thumb{width:100%;aspect-ratio:16/9;border-radius:6px}
.vw-tc-cover-meta{display:flex;align-items:baseline;justify-content:space-between;gap:6px;color:var(--vw-ink-4);font-size:9.5px;line-height:13px;font-variant-numeric:tabular-nums}
.vw-tc-cover-meta b{color:var(--vw-ink-2);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-cover-meta i{flex:none;font-style:normal}
.vw-tc-quota{margin:0;padding-top:8px;border-top:.5px solid var(--vw-line);color:var(--vw-ink-4);font-size:10px;line-height:15px}
.vw-tc-note{margin:0;padding:10px 12px;border-radius:10px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:11.5px;line-height:18px}
.vw-tc-skel{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.vw-tc-skel i{height:66px;border-radius:12px;background:linear-gradient(90deg,var(--vw-hover) 25%,var(--vw-active) 50%,var(--vw-hover) 75%);background-size:200% 100%;animation:vw-shimmer 1.5s linear infinite}
.vw-tc-legacy{display:flex;flex-direction:column;gap:10px;min-width:0;padding-top:2px}
.vw-tc-legacy-head{display:flex;align-items:center;gap:8px;width:100%;height:40px;padding:0 12px;border-radius:12px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink);font-size:13px;text-align:left;transition:box-shadow .16s}
.vw-tc-legacy-head:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-legacy-head svg{flex:none;color:var(--vw-ink-4);transition:transform .2s var(--vw-ease)}
.vw-tc-legacy-head[aria-expanded=true] svg{transform:rotate(180deg)}
.vw-tc-legacy-count{padding:0 6px;border-radius:999px;background:var(--vw-hover);color:var(--vw-accent);font-size:10.5px;line-height:18px;font-variant-numeric:tabular-nums}
.vw-tc-legacy-body{display:flex;flex-direction:column;gap:12px;min-width:0}
.vw-tc-legacy-note{padding-left:2px}
@container vw (max-width:1180px){
.vw-tc-lanes{gap:6px}
}
@container vw (max-width:900px){
.vw-tc-head{flex-direction:column;align-items:stretch;gap:10px}
.vw-tc-head-actions{margin-left:0}
.vw-tc-scope{grid-template-columns:minmax(0,1fr)}
.vw-tc-scope .vw-tc-step{align-self:start;padding-top:0}
.vw-tc-ask-foot,.vw-tc-brief{grid-column:1}
.vw-tc-brief{grid-template-columns:minmax(0,1fr)}
.vw-tc-body{grid-template-columns:minmax(0,1fr)}
.vw-tc-detail{position:static;max-height:none}
}
@container vw (max-width:620px){
.vw-tc-scope{grid-template-columns:minmax(0,1fr)}
.vw-tc-ask{flex-wrap:wrap}
.vw-tc-ask .vw-tc-scan{width:100%}
.vw-tc-skel{grid-template-columns:repeat(2,minmax(0,1fr))}
.vw-tc-current{flex-basis:100%;text-align:left}
.vw-tc-actions{grid-template-columns:minmax(0,1fr)}
.vw-tc-row{grid-template-columns:24px 64px minmax(0,1fr)}
.vw-tc-thumb{width:64px}
.vw-tc-heat{grid-column:1/-1;flex-direction:row;align-items:baseline;justify-content:flex-end;gap:6px}
.vw-tc-covers{grid-template-columns:repeat(2,minmax(0,1fr))}
.vw-tc-list-head{display:none}
}
.vw-channel-field{display:flex;flex-direction:column;gap:6px}
.vw-channel-picked{display:flex;align-items:center;gap:10px;height:34px;padding:0 6px 0 11px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-channel-picked b{flex:1;min-width:0;font-size:12.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-channel-picked .vw-ghost{height:26px;padding:0 8px;font-size:11px}

.vw-player-scrim{position:absolute;inset:0;z-index:44;display:flex;align-items:center;justify-content:center;padding:22px;background:var(--dsw-alias-bg-mask-1);backdrop-filter:blur(3px);animation:vw-fade .28s both}
.vw-player{width:min(1080px,100%);max-height:100%;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:color-mix(in srgb,var(--vw-layer-1) 97%,transparent);backdrop-filter:blur(26px) saturate(140%);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),var(--dsw-elevation-prominent);animation:vw-pop-up .32s var(--vw-ease) both;outline:none}
.vw-player-head{display:flex;align-items:center;gap:10px;flex:none;height:44px;padding:0 8px 0 14px}
.vw-player-head b{min-width:0;font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-player-head a{height:28px;font-size:11.5px;text-decoration:none}
.vw-player-head .vw-icon{width:28px;height:28px;border-radius:50%}
.vw-player-stage{position:relative;flex:none;width:min(100%,calc(max(220px,100vh - 262px) * 16 / 9));aspect-ratio:16/9;margin:0 auto;overflow:hidden;background:var(--vw-media)}
.vw-player-stage>video,.vw-player-stage>img{display:block;width:100%;height:100%;object-fit:contain;background:var(--vw-media)}
.vw-player-stage>img{object-fit:cover;opacity:.35}
.vw-player-err{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:24px;text-align:center;color:color-mix(in srgb,var(--vw-on-media) 76%,transparent)}
.vw-player-err p{max-width:340px;font-size:11.5px}
.vw-player-err .vw-ghost{color:var(--vw-on-media)}
.vw-stamp{position:absolute;left:14px;top:12px;display:flex;gap:5px;pointer-events:none}
.vw-stamp span{height:22px;padding:0 8px;border-radius:6px;background:color-mix(in srgb,var(--vw-media) 55%,transparent);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 14%,transparent);color:color-mix(in srgb,var(--vw-on-media) 82%,transparent);font-size:10px;line-height:22px;font-variant-numeric:tabular-nums}
.vw-player-foot{display:flex;align-items:center;gap:12px;flex:none;min-height:60px;padding:11px 16px 13px}
.vw-what{flex:1;min-width:0}
.vw-what h3{font-size:14px;line-height:20px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-what p{font-size:10px;line-height:15px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-row-actions{display:flex;gap:6px;flex:none}
.vw-row-actions .vw-primary,.vw-row-actions .vw-ghost{height:32px;font-size:12px}

.vw-studio{display:grid;grid-template-columns:206px minmax(0,1fr) 292px;grid-template-rows:minmax(0,1fr) auto;height:100%;min-height:0;padding:0 18px 0 8px;overflow:hidden}
.vw-studio-empty{grid-template-columns:206px minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
.vw-studio-empty:not(:has(.vw-studio-side)){grid-template-columns:minmax(0,1fr);padding:0 26px}
.vw-studio-empty>.vw-empty{align-self:center;margin:24px 0 24px 16px}
.vw-studio-empty:not(:has(.vw-studio-side))>.vw-empty{margin:24px 0}
.vw-studio-empty>.vw-queue{grid-column:-2/-1}
.vw-studio-side{grid-row:1/3;min-width:0;padding:8px 12px 16px 0;overflow:auto;scrollbar-width:none}
.vw-src{display:flex;gap:9px;width:100%;margin-top:2px;padding:7px;border-radius:10px;text-align:left;transition:background .15s}
.vw-src:hover:not(:disabled){background:var(--vw-hover)}
.vw-src[aria-pressed=true]{background:var(--vw-active);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-root .vw-src:disabled{opacity:.42}
.vw-src .vw-thumb{width:70px;height:40px;aspect-ratio:auto;border-radius:6px}
.vw-src-info{display:flex;flex-direction:column;gap:1px;min-width:0;padding-top:1px}
.vw-src-info b{font-size:11px;line-height:15px;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vw-src-info span{font-size:9.5px;line-height:13px;color:var(--vw-ink-4);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-studio-main{grid-column:2;grid-row:1;min-width:0;padding:8px 16px 10px;overflow:auto;scrollbar-width:thin}
.vw-studio-title{display:flex;align-items:flex-end;gap:14px;padding:2px 0 12px}
.vw-studio-title h1{font-size:22px;line-height:30px;font-weight:400;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-preview{position:relative;width:min(100%,calc(max(200px,100vh - 400px) * 16 / 9));aspect-ratio:16/9;margin:0 auto;border-radius:16px;overflow:hidden;background:var(--vw-media);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),var(--dsw-elevation-prominent)}
.vw-preview>video,.vw-preview>img{display:block;width:100%;height:100%;object-fit:contain;background:var(--vw-media)}
.vw-preview>img{object-fit:cover}
.vw-buffer{position:absolute;left:50%;top:50%;z-index:2;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:2px solid color-mix(in srgb,var(--vw-on-media) 20%,transparent);border-top-color:color-mix(in srgb,var(--vw-on-media) 78%,transparent);animation:vw-spin .9s linear infinite;pointer-events:none}
.vw-sweep{position:absolute;inset:-30% -20%;z-index:1;pointer-events:none;background:linear-gradient(104deg,transparent 36%,color-mix(in srgb,var(--vw-hot) 10%,transparent) 44%,color-mix(in srgb,var(--vw-on-media) 50%,transparent) 50%,color-mix(in srgb,var(--vw-on-media) 82%,transparent) 52%,color-mix(in srgb,var(--vw-hot) 14%,transparent) 58%,transparent 66%);mix-blend-mode:screen;transform:translateX(-34%);animation:vw-sweep 4s linear infinite}
.vw-preview .vw-stamp{left:11px;top:11px;z-index:2}
.vw-compare{position:absolute;right:11px;top:11px;z-index:2;display:flex;padding:3px;border-radius:8px;background:color-mix(in srgb,var(--vw-media) 55%,transparent);backdrop-filter:blur(10px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 14%,transparent)}
.vw-compare button{height:22px;padding:0 8px;border-radius:6px;color:color-mix(in srgb,var(--vw-on-media) 62%,transparent)!important;font-size:10px}
.vw-compare button[aria-pressed=true]{background:color-mix(in srgb,var(--vw-on-media) 90%,transparent);color:var(--vw-media)!important}
.vw-timeline-wrap{margin-top:10px;padding:0 7px}
.vw-timeline{--vw-tl-grab:16px;position:relative;height:44px;border-radius:9px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);cursor:pointer;touch-action:none;outline:0}
.vw-timeline:focus-visible{box-shadow:inset 0 0 0 .5px var(--vw-line),0 0 0 2px var(--vw-accent)}
.vw-timeline[data-drag]{cursor:grabbing}
.vw-timeline i,.vw-tl-handle{position:absolute;top:7px;bottom:7px}
.vw-tl-base{left:0;right:0;border-radius:9px;background:linear-gradient(90deg,color-mix(in srgb,var(--vw-accent) 16%,transparent),var(--vw-hover) 40%,color-mix(in srgb,var(--vw-hot) 12%,transparent))}
.vw-tl-film{left:0;right:0;border-radius:9px;background-position:0 0;background-size:100% 100%;background-repeat:no-repeat;background-color:var(--vw-media);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-timeline[data-film] .vw-tl-wave{display:none}
.vw-tl-wave{left:0;right:0;background-image:repeating-linear-gradient(90deg,var(--vw-line) 0 1px,transparent 1px 9px);opacity:.6}
.vw-tl-silence{background:color-mix(in srgb,var(--vw-accent) 12%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-accent) 30%,transparent)}
.vw-tl-remove{background:repeating-linear-gradient(135deg,var(--vw-bg) 0 4px,var(--vw-layer-3) 4px 8px);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tl-dim{z-index:2;background:color-mix(in srgb,var(--vw-bg) 78%,transparent);box-shadow:inset 0 0 0 .5px var(--vw-line);pointer-events:none}
.vw-timeline .vw-tl-head{top:0;bottom:0;z-index:4;width:1px;background:var(--vw-ink);transition:left .18s linear;pointer-events:none}
.vw-timeline .vw-tl-head::before{content:'';position:absolute;top:0;bottom:0;left:-8px;right:-8px;pointer-events:auto;cursor:grab}
.vw-timeline .vw-tl-head::after{content:'';position:absolute;top:50%;left:50%;width:12px;height:12px;border-radius:50%;background:var(--vw-ink);box-shadow:0 0 0 2px var(--vw-bg);transform:translate(-50%,-50%);transition:transform .12s var(--vw-ease)}
.vw-timeline:hover .vw-tl-head::after{transform:translate(-50%,-50%) scale(1.15)}
.vw-timeline .vw-tl-drag{transition:none}
.vw-tl-handle{width:3px;z-index:5;border-radius:2px;background:color-mix(in srgb,var(--vw-ink) 38%,transparent);cursor:ew-resize;outline:0;transition:background .12s}
.vw-tl-handle::before{content:'';position:absolute;top:0;bottom:0;left:calc(var(--vw-tl-grab) / -2);right:calc(var(--vw-tl-grab) / -2)}
.vw-tl-grip{position:absolute;top:-1px;bottom:-1px;left:50%;width:9px;border-radius:3px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vw-ink) 34%,transparent);transform:translateX(-50%);transition:box-shadow .12s,background .12s}
.vw-tl-handle:hover,.vw-tl-handle:focus-visible,.vw-timeline[data-drag=in] .vw-tl-in,.vw-timeline[data-drag=out] .vw-tl-out{background:var(--vw-accent)}
.vw-tl-handle:focus-visible .vw-tl-grip,.vw-tl-handle:hover .vw-tl-grip{box-shadow:inset 0 0 0 1.5px var(--vw-accent)}
.vw-tl-in .vw-tl-grip,.vw-tl-out .vw-tl-grip{background:var(--vw-ink)}
.vw-tl-tip{position:absolute;bottom:calc(100% + 6px);z-index:6;padding:1px 5px;border-radius:5px;background:var(--vw-ink);color:var(--vw-bg);font-size:10px;line-height:15px;font-variant-numeric:tabular-nums;white-space:nowrap;transform:translateX(-50%);pointer-events:none}
.vw-tl-legend{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:7px;font-size:10px;line-height:14px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-tl-legend i{display:inline-block;width:7px;height:7px;margin-right:4px;border-radius:2px;vertical-align:-.5px}
.vw-lg-keep{background:var(--vw-active)}
.vw-lg-remove{background:repeating-linear-gradient(135deg,var(--vw-bg) 0 2px,var(--vw-ink-4) 2px 4px)}
.vw-lg-silence{background:color-mix(in srgb,var(--vw-accent) 30%,transparent)}
.vw-lg-window{background:var(--vw-ink-3)}
.vw-tl-window{color:var(--vw-ink-3);font-variant-numeric:tabular-nums}
.vw-tl-legend [data-analysis=error]{color:var(--vw-error)}
.vw-studio-fx{grid-column:3;grid-row:1/3;display:flex;flex-direction:column;min-width:0;padding:8px 0 16px 16px;border-left:.5px solid var(--vw-line);overflow:auto;overflow-x:hidden;scrollbar-width:none}
.vw-fx-head{display:flex;align-items:center;justify-content:space-between;padding:0 2px 10px}
.vw-fx-head b{font-size:11px;line-height:16px;color:var(--vw-ink-3);letter-spacing:.06em;font-weight:500}
.vw-fx-head span{font-size:10px;color:var(--vw-ink-4)}
.vw-fx{margin-bottom:7px;padding:9px 10px;border-radius:12px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:background .16s,box-shadow .16s,opacity .16s}
.vw-fx[data-on=true]{background:var(--vw-active);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-fx[data-blocked=true]{opacity:.4}
.vw-fx-top{display:flex;align-items:center;gap:8px;width:100%;padding:0;text-align:left}
.vw-fx-top[aria-disabled=true]{cursor:not-allowed}
.vw-fx-ic{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:7px;background:var(--vw-hover);color:var(--vw-ink-3)}
.vw-fx[data-on=true] .vw-fx-ic{background:var(--vw-active);color:var(--vw-ink)}
.vw-fx-name{flex:1;min-width:0;font-size:12px;line-height:17px;color:var(--vw-ink-2);overflow-wrap:anywhere}
.vw-fx[data-on=true] .vw-fx-name{color:var(--vw-ink)}
.vw-fx-name em{display:block;font-style:normal;font-size:9.5px;line-height:13px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums;white-space:normal}
.vw-fx-why{margin-top:5px;font-size:9.5px;line-height:13px;color:var(--vw-error)}
.vw-params{margin-top:8px;padding-top:8px;border-top:.5px solid var(--vw-line)}
.vw-param{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 8px;margin-bottom:7px}
.vw-param:last-child{margin-bottom:0}
.vw-param label{font-size:10.5px;line-height:15px;color:var(--vw-ink-4)}
.vw-param-value{display:inline-flex;align-items:baseline;gap:2px}
.vw-param-value input{width:52px;height:20px;padding:0 4px;border:0;border-radius:5px;background:transparent;color:var(--vw-ink-2);font-size:10.5px;text-align:right;font-variant-numeric:tabular-nums;outline:0;-moz-appearance:textfield}
.vw-param-value input::-webkit-inner-spin-button,.vw-param-value input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.vw-param-value input:hover,.vw-param-value input:focus{background:var(--vw-hover)}
.vw-param-value input[aria-invalid=true]{color:var(--vw-error);box-shadow:inset 0 0 0 1px var(--vw-error)}
.vw-param-value small{font-size:9.5px;color:var(--vw-ink-4)}
.vw-param input[type=range]{grid-column:1/-1;width:100%;height:14px;margin:1px 0 0;-webkit-appearance:none;appearance:none;background:none;outline:0;accent-color:var(--vw-primary)}
.vw-param input[type=range]::-webkit-slider-runnable-track{height:2px;border-radius:2px;background:var(--vw-line-strong)}
.vw-param input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:10px;height:10px;margin-top:-4px;border-radius:50%;background:var(--vw-ink);box-shadow:0 0 0 2px var(--vw-layer-1);cursor:pointer}
.vw-param input[type=range]:focus-visible::-webkit-slider-thumb{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-fx-error{grid-column:1/-1;font-size:10px;line-height:14px;color:var(--vw-error)}
.vw-fx-summary{margin-top:9px;padding:9px 10px;border-radius:10px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);font-size:11px;line-height:16px;color:var(--vw-ink-3);overflow-wrap:anywhere}
.vw-fx-summary b{font-weight:500;color:var(--vw-ink-2)}
.vw-studio-fx>.vw-error{margin-top:9px;font-size:11.5px}
.vw-plans{margin-bottom:14px;padding-bottom:12px;border-bottom:.5px solid var(--vw-line)}
.vw-plans>.vw-fx-head{padding-bottom:7px}
.vw-plan-dirty{font-size:10px;line-height:14px;color:var(--vw-hot);font-variant-numeric:tabular-nums}
.vw-plan-list{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none;max-height:168px;overflow:auto;scrollbar-width:thin}
.vw-plan-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:auto auto;align-items:center;gap:0 7px;width:100%;padding:6px 8px;border-radius:9px;text-align:left;transition:background .15s,box-shadow .15s}
.vw-plan-row:hover{background:var(--vw-hover)}
.vw-plan-row[data-active=true]{background:var(--vw-active);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-plan-dot{grid-row:1/3;width:6px;height:6px;border-radius:50%;background:var(--vw-line-strong)}
.vw-plan-dot[data-status=draft]{background:transparent;box-shadow:inset 0 0 0 1px var(--vw-ink-4)}
.vw-plan-dot[data-status=rendered]{background:var(--vw-ok)}
.vw-plan-dot[data-status=dirty]{background:var(--vw-hot)}
.vw-plan-name{grid-column:2;min-width:0;font-size:11.5px;line-height:16px;font-weight:500;color:var(--vw-ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-plan-row[data-active=true] .vw-plan-name{color:var(--vw-ink)}
.vw-plan-meta{grid-column:2;min-width:0;font-size:9.5px;line-height:13px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-plan-state{grid-column:3;grid-row:1/3;font-style:normal;font-size:9px;line-height:12px;color:var(--vw-ink-4);white-space:nowrap}
.vw-plan-row[data-status=draft] .vw-plan-state{color:var(--vw-ink-4)}
.vw-plan-row[data-status=rendered] .vw-plan-state{color:var(--vw-ok)}
.vw-plan-row[data-status=dirty] .vw-plan-state{color:var(--vw-hot)}
.vw-plan-empty{margin:2px 0 6px;font-size:10px;line-height:14px;color:var(--vw-ink-4)}
.vw-plan-tools{display:flex;align-items:center;gap:6px;margin-top:6px}
.vw-plan-new{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:7px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);font-size:10.5px;color:var(--vw-ink-3);white-space:nowrap}
.vw-plan-new:hover{background:var(--vw-active);color:var(--vw-ink)}
.vw-plan-acts{display:inline-flex;align-items:center;gap:1px;margin-left:auto}
.vw-plan-acts .vw-icon{width:22px;height:22px;border-radius:6px;color:var(--vw-ink-4)}
.vw-plan-acts .vw-icon:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-plan-rename{display:flex;align-items:center;gap:4px;margin-top:6px}
.vw-plan-rename input{flex:1;min-width:0;height:26px;padding:0 8px;border:0;border-radius:7px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink);font-size:11px;outline:0}
.vw-plan-rename input:focus-visible{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-plan-rename .vw-icon{width:24px;height:24px;border-radius:6px}
.vw-chg{display:inline-block;width:5px;height:5px;margin-left:4px;border-radius:50%;background:var(--vw-hot);vertical-align:1px}
.vw-fx-name>.vw-chg{margin-left:5px;vertical-align:2px}
.vw-tl-window{display:inline-flex;align-items:baseline}
.vw-plan-picker{max-height:min(60vh,460px);overflow:auto}
.vw-plan-sources{display:flex;flex-direction:column;gap:2px;margin:0;padding:0;list-style:none}
.vw-plan-source{display:flex;align-items:center;gap:10px;width:100%;padding:7px 8px;border-radius:9px;text-align:left}
.vw-plan-source:hover{background:var(--vw-hover)}
.vw-plan-source .vw-thumb{flex:none;width:64px;height:36px;aspect-ratio:auto;border-radius:6px}
.vw-plan-source>span{display:flex;flex-direction:column;min-width:0}
.vw-plan-source b{font-size:12px;line-height:17px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-plan-source small{font-size:10px;line-height:14px;color:var(--vw-ink-4);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-start{width:100%;height:38px;margin-top:9px;border-radius:11px!important;font-size:12.5px}
.vw-start-note{margin-top:7px;text-align:center;font-size:10px;line-height:14px}
.vw-queue{grid-column:2;grid-row:2;min-width:0;max-height:190px;display:flex;flex-direction:column;padding:9px 16px 10px;border-top:.5px solid var(--vw-line)}
.vw-queue-head{display:flex;align-items:center;gap:9px;padding:0 0 7px}
.vw-queue-head b{font-size:10.5px;line-height:16px;color:var(--vw-ink-3);letter-spacing:.05em;font-weight:500}
.vw-queue-head span{font-size:10px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-queue-clear{height:22px;padding:0 6px;border-radius:6px;color:var(--vw-ink-4)!important;font-size:10.5px}
.vw-queue-clear:hover{background:var(--vw-hover);color:var(--vw-ink-3)!important}
.vw-queue-list{display:flex;flex-direction:column;gap:5px;min-height:0;overflow:auto;scrollbar-width:thin}
.vw-q-row{display:flex;align-items:center;gap:10px;min-height:36px;padding:4px 6px;border-radius:8px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-q-row .vw-thumb{width:48px;height:27px;aspect-ratio:auto;border-radius:4px}
.vw-q-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.vw-q-info b{font-size:11px;line-height:15px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-q-info span{font-size:9.5px;line-height:13px;color:var(--vw-ink-4);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-q-bar{flex:none;width:100px;height:2px;border-radius:2px;background:var(--vw-active);overflow:hidden}
.vw-q-bar i{display:block;height:100%;background:var(--vw-hot);transition:width .3s linear}
.vw-q-row[data-status=done] .vw-q-bar i{background:var(--vw-ok)}
.vw-q-row:is([data-status=failed],[data-status=cancelled]) .vw-q-bar i{background:var(--vw-error)}
.vw-q-status{flex:none;width:48px;text-align:right;font-size:10px;line-height:13px;color:var(--vw-ink-4);font-variant-numeric:tabular-nums}
.vw-q-row[data-status=done] .vw-q-status{color:var(--vw-ok)}
.vw-q-row[data-status=failed] .vw-q-status{color:var(--vw-error)}
.vw-q-act{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:6px;color:var(--vw-ink-4)}
button.vw-q-act:hover{background:var(--vw-active);color:var(--vw-ink)}
.vw-q-empty{padding:14px 0;text-align:center;font-size:10.5px;color:var(--vw-ink-4)}

@keyframes vw-breathe{50%{opacity:.35;transform:scale(.85)}}
@keyframes vw-shimmer{to{background-position:-200% 0}}
@keyframes vw-sheet-in{from{transform:translateX(102%)}}
@keyframes vw-pop-up{from{opacity:0;transform:translateY(14px)}}
@keyframes vw-sweep{to{transform:translateX(34%)}}
@keyframes vw-spin{to{transform:rotate(360deg)}}
@keyframes vw-rise{from{opacity:0;transform:translate(-50%,16px)}}
@container vw (max-width:1320px){.vw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container vw (max-width:1180px){.vw-stats{gap:20px}.vw-studio{grid-template-columns:176px minmax(0,1fr) 264px}.vw-studio{padding-right:12px}}
@container vw (max-width:1040px){
.vw-brand b{display:none}
.vw-stats{gap:16px}
.vw-studio,.vw-studio-empty{display:block;height:auto;min-height:0;padding:0 16px 24px;overflow:visible}
.vw-studio-side{grid-row:auto;display:flex;gap:6px;padding:0 0 10px;overflow-x:auto;scrollbar-width:none}
.vw-studio-side .vw-rail-head{display:none}
.vw-src{flex:none;width:auto;min-width:180px;max-width:230px;margin:0}
.vw-studio-main{grid-column:auto;padding:0 0 14px;overflow:visible}
.vw-studio-fx{grid-column:auto;grid-row:auto;display:block;padding:14px 0 0;border-left:0;border-top:.5px solid var(--vw-line);overflow:visible}
.vw-studio-fx>div[role=group]{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:0 10px}
.vw-queue{grid-column:auto;grid-row:auto;max-height:none;margin-top:12px;padding:10px 0 0}
}
@container vw (max-width:900px){
.vw-brand,.vw-runner{display:none}
.vw-account-name{display:none}
.vw-account{padding:0 5px}
.vw-nav{overflow-x:auto;scrollbar-width:none}
.vw-board{display:block;height:auto;padding:0 16px 72px}
.vw-rail{width:auto;flex-direction:row;align-items:center;gap:6px;padding:2px 0 12px;overflow-x:auto}
.vw-rail-head,.vw-rail-divider,.vw-rail-foot,.vw-platform-row,.vw-watch-kw,.vw-watch-rules,.vw-watch-foot,.vw-watch-gear{display:none}
.vw-watch-all{width:auto;flex:none;height:32px;padding:0 11px;background:var(--vw-hover);font-size:12px}
.vw-watch-all .vw-num{display:none}
.vw-watch-card{flex:none;margin:0;background:var(--vw-hover)}
.vw-watch-main{padding:6px 11px}
.vw-watch-name{font-size:12px}
.vw-watch-card.vw-on,.vw-watch-all.vw-on{background:var(--vw-primary);box-shadow:none}
.vw-watch-card.vw-on .vw-watch-name,.vw-watch-all.vw-on{color:var(--vw-on-primary)}
.vw-watch-card.vw-on::before{display:none}
.vw-main{display:block;padding:0;border-left:0;overflow:visible}
.vw-head{align-items:flex-start;flex-direction:column;gap:10px}
.vw-head h1{font-size:26px;line-height:34px;white-space:normal}
.vw-sub{white-space:normal}
.vw-stats{width:100%;gap:22px}
.vw-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr))}
.vw-library{display:block;padding:0 16px 28px}
.vw-topics{padding:0 16px 28px}
.vw-topics-body{grid-template-columns:minmax(0,1fr)}
.vw-cross-grid{grid-template-columns:minmax(0,1fr)}
.vw-demand{position:static}
.vw-lib-rail{display:none}
.vw-lib-tools .vw-searchbox{flex-basis:100%;max-width:none}
.vw-asset-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px}
.vw-player-scrim{padding:8px}
.vw-player-stage{width:100%;max-height:42vh}
.vw-player-foot{flex-wrap:wrap;padding:10px 12px 12px}
.vw-row-actions{width:100%;flex-wrap:wrap}
.vw-studio,.vw-studio-empty{display:block;height:auto;padding:0 16px 24px}
.vw-studio-side{display:flex;gap:6px;padding:0 0 12px;overflow-x:auto}
.vw-studio-side .vw-rail-head{display:none}
.vw-src{flex:none;width:auto;min-width:200px;max-width:240px;margin:0}
.vw-studio-main{padding:0 0 12px;overflow:visible}
.vw-studio-title h1{font-size:19px;line-height:26px;white-space:normal}
.vw-preview{width:100%}
.vw-studio-fx{padding:12px 0 0;border-left:0;border-top:.5px solid var(--vw-line);overflow:visible}
.vw-queue{max-height:none;margin-top:12px;padding:10px 0 0}
.vw-q-bar{width:60px}
.vw-studio-empty>.vw-empty{margin:12px 0}
.vw-selbar .vw-ghost span{display:none}
}
@container vw (max-width:640px){
.vw-toolbar{padding:0 10px;gap:8px}
.vw-nav button{padding:0 10px}
.vw-account{display:none}
.vw-toolbar .vw-primary span{display:none}
.vw-toolbar .vw-primary{padding:0 11px}
.vw-head h1{font-size:23px;line-height:30px}
.vw-stats dd{font-size:20px;line-height:24px}
.vw-searchbox{max-width:none;order:-1;flex-basis:100%}
.vw-cross-head{flex-direction:column;align-items:stretch}
.vw-cross-form{flex-basis:auto}
.vw-monid-row{flex-wrap:wrap}
.vw-monid-actions{width:100%}
.vw-switchy span{display:none}
.vw-creator{grid-template-columns:minmax(0,1fr) auto auto;gap:10px}
.vw-creator-top,.vw-creator-best{display:none}
}
.vw-grow{flex:1 1 auto;min-width:0}
.vw-player-head>.vw-icon:last-child{margin-left:auto}
.vw-projbar{position:relative;flex:none;display:flex;align-items:center;gap:6px;height:34px;max-width:48vw;padding:0 4px 0 6px;border-radius:999px;background:var(--vw-glass);backdrop-filter:blur(24px) saturate(160%);box-shadow:inset 0 0 0 .5px var(--vw-line);white-space:nowrap}
.vw-projbar>*{flex:none}
.vw-projbar-idle{gap:2px;padding:0;background:none;backdrop-filter:none;box-shadow:none}
.vw-chip-btn{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 10px;border-radius:999px;background:var(--vw-glass);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:12px;transition:background .16s,color .16s}
.vw-chip-btn:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-projbar-pick{display:flex;align-items:center;min-width:0;max-width:16ch;height:26px;padding:0 7px;border-radius:999px;color:var(--vw-ink)}
.vw-projbar-pick:hover{background:var(--vw-hover)}
.vw-projbar-title{overflow:hidden;text-overflow:ellipsis;font-size:12.5px;line-height:18px;font-weight:600}
.vw-projbar-now{max-width:9ch;overflow:hidden;text-overflow:ellipsis;font-size:11.5px;color:var(--vw-ink-3)}
.vw-projbar .vw-primary{height:26px;border-radius:999px;padding:0 10px;font-size:11.5px;font-weight:500}
.vw-projbar .vw-icon{width:26px;height:26px;border-radius:50%}
.vw-projbar .vw-icon:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-projbar-next{max-width:17ch;overflow:hidden;text-overflow:ellipsis}
.vw-projbar-more{position:relative;display:flex}
.vw-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:40;display:flex;flex-direction:column;min-width:186px;padding:4px;border-radius:12px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),0 16px 32px -12px rgba(0,0,0,.5)}
.vw-menu button{display:flex;align-items:center;gap:8px;height:32px;padding:0 9px;border-radius:8px;color:var(--vw-ink-2);font-size:12.5px;text-align:left;white-space:nowrap}
.vw-menu button:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-target{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;background:color-mix(in srgb,var(--vw-accent) 12%,transparent);color:var(--vw-accent);font-size:10.5px;font-weight:500;line-height:20px;white-space:nowrap}
.vw-target[data-on=false]{background:var(--vw-hover);color:var(--vw-ink-4)}
.vw-steps{display:flex;align-items:center;margin:0 2px}
.vw-steps li{display:flex;align-items:center}
.vw-step-line{display:block;width:11px;height:1px;margin:0 1px;background:var(--vw-line-strong)}
.vw-steps li:is([data-state=done],[data-state=now]) .vw-step-line{background:var(--vw-ok)}
.vw-step-mark{display:grid;place-items:center;width:14px;height:14px;font-size:10px;line-height:1;color:var(--vw-ink-4)}
.vw-steps li[data-state=done] .vw-step-mark{color:var(--vw-ok)}
.vw-steps li[data-state=now] .vw-step-mark{color:var(--vw-hot);font-size:8px}
.vw-projline{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin-top:8px}
.vw-selbar .vw-outline{height:30px;border-radius:999px}
.vw-lib-scope{margin-bottom:12px}
.vw-pub{display:flex;flex-direction:column;gap:22px;min-height:100%;padding:6px 26px 32px;max-width:920px}
.vw-pub-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding:0 0 4px}
.vw-pub-head h1{margin:5px 0 0;font-size:30px;line-height:38px;font-weight:300;letter-spacing:-.02em}
.vw-pub-sec{display:flex;flex-direction:column;gap:9px}
.vw-pub-sec h2{display:flex;align-items:center;gap:8px;font-size:11.5px;line-height:16px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;color:var(--vw-ink-4)}
.vw-pub-sec h2 em{display:inline-flex;align-items:center;height:17px;padding:0 6px;border-radius:999px;background:var(--vw-hover);color:var(--vw-ink-3);font-style:normal;font-size:10.5px;letter-spacing:0}
.vw-pub-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.vw-pub-row{display:flex;align-items:center;gap:8px;width:100%;min-height:52px;padding:10px 12px;border-radius:12px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);text-align:left;transition:background .16s,box-shadow .16s}
.vw-pub-row:hover{background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-pub-row b{overflow:hidden;text-overflow:ellipsis;max-width:24ch;font-size:13.5px;font-weight:500;white-space:nowrap}
.vw-pub-row .vw-icon,.vw-pub-row svg{flex:none;color:var(--vw-ink-4)}
.vw-pub-row .vw-note{margin-left:auto}
.vw-pub-empty{padding:64px 24px}
.vw-pack-inline{position:static;width:auto;max-width:none;border-left:0;box-shadow:none;background:transparent;animation:none}
.vw-aspect{position:absolute;left:6px;bottom:5px;height:16px;padding:0 5px;border-radius:4px;background:color-mix(in srgb,var(--vw-accent) 80%,var(--vw-media));color:var(--vw-on-media);font-size:9px;line-height:16px;font-variant-numeric:tabular-nums}
.vw-aspect-tag{display:inline-block;margin-right:5px;padding:0 4px;border-radius:3px;background:color-mix(in srgb,var(--vw-accent) 14%,transparent);color:var(--vw-accent);font-style:normal;font-size:9px;line-height:13px;font-variant-numeric:tabular-nums}
.vw-asset-acts{display:flex;flex-wrap:wrap;gap:6px;margin:0 2px 1px}
.vw-asset-go{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:7px;background:var(--vw-hover);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-2);font-size:11px;transition:background .15s,color .15s}
.vw-asset-go:hover{background:var(--vw-active);color:var(--vw-ink)}
.vw-q-pack{flex:none;display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border-radius:6px;box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3);font-size:10.5px}
.vw-q-pack:hover{background:var(--vw-active);color:var(--vw-ink)}
.vw-frame{display:flex;flex-direction:column;gap:7px;margin-bottom:12px;padding-bottom:12px;border-bottom:.5px solid var(--vw-line)}
.vw-frame .vw-fx-head{padding-bottom:2px}
.vw-frame .vw-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;align-self:stretch}
.vw-frame .vw-seg button{min-width:0;padding:0 4px;overflow:hidden;text-overflow:ellipsis}
.vw-frame-fit{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--vw-ink-3)}
.vw-frame-fit .vw-seg{flex:1;grid-template-columns:repeat(2,minmax(0,1fr))}
.vw-frame-notes{display:flex;flex-direction:column;gap:3px;font-size:10.5px;line-height:15px;color:var(--vw-ink-3)}
.vw-frame-project{color:var(--vw-ink-4)}
.vw-studio-target{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:1px!important;color:var(--vw-ink-3)}
.vw-studio-target span+span::before{content:"·";margin-right:10px;color:var(--vw-ink-4)}
.vw-start-hint{color:var(--vw-ink-4)}
.vw-tc-item{display:grid;grid-template-columns:minmax(0,1fr) 68px;gap:6px;min-width:0;align-items:stretch}
.vw-tc-make{display:flex;align-items:center;justify-content:center;padding:6px 2px;border-radius:12px;background:var(--vw-card);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);text-align:center!important;transition:background .16s,color .16s,box-shadow .16s}
.vw-tc-make-in{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
.vw-tc-make-in em{display:block;color:inherit;font-size:11px;line-height:13px;font-style:normal;letter-spacing:0;white-space:nowrap}
.vw-tc-make-in svg{flex:none;opacity:.7}
.vw-tc-make:hover .vw-tc-make-in svg{opacity:1}
.vw-tc-make:hover{background:color-mix(in srgb,var(--vw-accent) 8%,var(--vw-card));color:var(--vw-accent);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-tc-make-main{width:100%;height:38px;border-radius:10px;font-size:13px}
.vw-target-picks{display:flex;flex-wrap:wrap;gap:8px}
.vw-target-pick{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px var(--vw-line);color:var(--vw-ink-2);font-size:13px;cursor:pointer;transition:box-shadow .15s,color .15s}
.vw-target-pick:has(input:checked){box-shadow:inset 0 0 0 1px var(--vw-accent);color:var(--vw-ink)}
.vw-proj-list{display:flex;flex-direction:column;gap:6px;max-height:min(52vh,420px);overflow:auto}
.vw-proj-list li{display:flex;align-items:center;gap:6px;padding-right:4px;border-radius:var(--vw-r-md);background:var(--vw-hover)}
.vw-proj-pick{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;padding:8px 12px;border-radius:var(--vw-r-md)}
.vw-proj-pick:hover{background:var(--vw-active)}
.vw-proj-pick b{font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-proj-pick span{font-size:11.5px;line-height:17px;color:var(--vw-ink-3)}
.vw-proj-pick[aria-current=true] b{color:var(--vw-accent)}
.vw-pack-scrim{position:absolute;left:0;right:0;bottom:0;top:max(48px,var(--dsh-frame-top-clearance,48px));z-index:37;background:var(--dsw-alias-bg-mask-1);animation:vw-fade .3s both}
.vw-pack{position:absolute;z-index:38;top:max(48px,var(--dsh-frame-top-clearance,48px));right:0;bottom:0;width:min(540px,100%);display:flex;flex-direction:column;background:var(--vw-layer-1);border-left:.5px solid var(--vw-line-strong);box-shadow:var(--dsw-elevation-prominent);animation:vw-sheet-in .36s var(--vw-ease) both;outline:none}
.vw-root[data-narrow=true] .vw-pack{left:0;width:100%;border-left:0}
.vw-pack-head{flex:none;display:flex;align-items:flex-start;gap:10px;padding:14px 12px 12px 20px;border-bottom:.5px solid var(--vw-line)}
.vw-pack-headline{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.vw-pack-kicker{font-size:10.5px;line-height:16px;letter-spacing:.06em;color:var(--vw-ink-4)}
.vw-pack-head h2{font-size:18px;line-height:25px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-pack-body{flex:1;min-height:0;overflow:auto;padding:4px 20px 20px;scrollbar-width:thin}
.vw-pack-sec{padding:14px 0;border-bottom:.5px solid var(--vw-line)}
.vw-pack-sec:last-child{border-bottom:0}
.vw-pack-sec>h3{display:flex;align-items:center;gap:8px;margin-bottom:9px;font-size:11px;line-height:16px;font-weight:500;letter-spacing:.06em;color:var(--vw-ink-3)}
.vw-pack-sec>h3>span{flex:1}
.vw-pack-lines{display:flex;flex-direction:column;gap:8px}
.vw-pack-line{display:grid;grid-template-columns:68px minmax(0,1fr) auto;align-items:start;gap:8px}
.vw-pack-line .vw-target{justify-content:center;margin-top:1px}
.vw-pack-line>p{font-size:13px;line-height:20px;color:var(--vw-ink);overflow-wrap:anywhere}
.vw-pack-desc{max-height:220px;overflow:auto;padding:9px 11px;border-radius:10px;background:var(--vw-hover);white-space:pre-wrap;font-size:12.5px;line-height:20px;color:var(--vw-ink-2);overflow-wrap:anywhere}
.vw-pack-line>.vw-pack-tags{display:flex;flex-wrap:wrap;gap:4px}
.vw-pack-tags span{height:22px;padding:0 7px;border-radius:5px;background:var(--vw-hover);color:var(--vw-ink-3);font-size:11px;line-height:22px}
.vw-pack-copy{flex:none;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:7px;box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3);font-size:11px;letter-spacing:0;white-space:nowrap}
.vw-pack-copy:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-pack-covers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}
.vw-pack-cover{position:relative;aspect-ratio:9/16;border-radius:9px;overflow:hidden;background:var(--vw-media);box-shadow:inset 0 0 0 .5px var(--vw-line);transition:box-shadow .15s,opacity .15s}
.vw-pack-cover img{width:100%;height:100%;object-fit:cover}
.vw-pack-cover:hover{box-shadow:0 0 0 1px var(--vw-line-strong)}
.vw-pack-cover[aria-pressed=true]{box-shadow:0 0 0 2px var(--vw-accent)}
.vw-pack-cover[aria-busy=true]{opacity:.65}
.vw-pack-sources{display:flex;flex-direction:column;gap:7px}
.vw-pack-sources li{display:flex;flex-direction:column;gap:1px;min-width:0;font-size:12px;line-height:18px}
.vw-pack-sources a{display:inline-flex;align-items:center;gap:5px;color:var(--vw-accent);text-decoration:none;overflow-wrap:anywhere}
.vw-pack-sources a:hover{text-decoration:underline}
.vw-pack-sources span{font-size:11px;color:var(--vw-ink-4)}
.vw-pack-form{display:flex;flex-direction:column;gap:7px}
.vw-pack :is(textarea,input[type=url]){width:100%;border:0;border-radius:10px;background:var(--vw-card);box-shadow:inset 0 0 0 1px var(--vw-line);color:var(--vw-ink);font-size:12.5px;outline:0;transition:box-shadow .18s}
.vw-pack textarea{min-height:66px;padding:8px 11px;line-height:19px;resize:vertical}
.vw-pack input[type=url]{flex:1;min-width:0;height:32px;padding:0 10px}
.vw-pack :is(textarea,input[type=url]):focus{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-pack :is(textarea,input)[aria-invalid=true]{box-shadow:inset 0 0 0 1px var(--vw-error)}
.vw-pack-row{display:flex;align-items:center;gap:8px;min-width:0}
.vw-pack-row .vw-primary,.vw-pack-row .vw-ghost{height:30px;border-radius:9px;font-size:12px}
.vw-pack-link{display:flex;flex-direction:column;gap:5px;margin-top:8px}
.vw-pack-link .vw-target{flex:none;min-width:68px;justify-content:center}
.vw-pack-open{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--vw-accent);text-decoration:none}
.vw-pack-export{display:flex;flex-direction:column;align-items:stretch;gap:8px}
.vw-pack-export-go{align-self:flex-start;height:32px;border-radius:10px;font-size:12.5px}
.vw-pack-export-hint{font-size:11.5px;line-height:17px;color:var(--vw-ink-3)}
.vw-pack-export-done{display:flex;flex-direction:column;gap:6px;min-width:0}
.vw-pack-export-row{display:flex;align-items:center;gap:7px;min-width:0}
.vw-pack-export-label{flex:none;font-size:11px;line-height:17px;color:var(--vw-ink-4);white-space:nowrap}
.vw-pack-export-path{flex:1 1 auto;min-width:0;padding:5px 9px;border-radius:7px;background:var(--vw-hover);color:var(--vw-ink-2);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;user-select:text}
.vw-pack-export-copy{flex:none}
.vw-pack-export-warnings{display:flex;flex-direction:column;gap:3px;padding-left:14px;list-style:disc;font-size:11px;line-height:16px;color:var(--vw-ink-3)}
.vw-pack-export-error{font-size:11.5px;line-height:17px;color:var(--vw-error)}
.vw-pack-checks{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.vw-pack-checks li{display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border-radius:9px;background:var(--vw-hover)}
.vw-pack-checks i{flex:none;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:color-mix(in srgb,var(--vw-ok) 16%,transparent);color:var(--vw-ok);font-style:normal;font-size:11px;font-weight:700;line-height:1}
.vw-pack-checks li[data-ok=false] i{background:color-mix(in srgb,var(--vw-hot) 18%,transparent);color:var(--vw-hot)}
.vw-pack-checks span{display:flex;flex-direction:column;gap:1px;min-width:0}
.vw-pack-checks b{font-size:12px;line-height:18px;font-weight:500}
.vw-pack-checks small{font-size:10.5px;line-height:15px;color:var(--vw-ink-3)}
.vw-pack-score{font-style:normal;font-size:11px;letter-spacing:0;color:var(--vw-ink-2)}
.vw-pack-foot{flex:none;display:flex;align-items:center;gap:8px;padding:10px 20px 12px;border-top:.5px solid var(--vw-line)}
.vw-pack-foot .vw-ghost{height:32px;border-radius:10px}
.vw-pack-empty{display:flex;flex-direction:column;align-items:center;gap:12px;padding:56px 12px;text-align:center}
.vw-pack-empty>p{max-width:40ch;font-size:13px;line-height:21px;color:var(--vw-ink-3)}
.vw-pack-reason{color:var(--vw-hot)}
@container vw (max-width:640px){
.vw-projbar{margin:0 10px 6px}
.vw-pack-covers{grid-template-columns:repeat(2,minmax(0,1fr))}
.vw-pack-line{grid-template-columns:minmax(0,1fr) auto}
.vw-pack-line .vw-target{grid-column:1/-1;justify-self:start}
.vw-tc-item{grid-template-columns:minmax(0,1fr)}
.vw-tc-make{height:32px}
.vw-tc-make-in{flex-direction:row;gap:5px}
}
@container vw (max-width:620px){
.vw-pack-export-row{flex-wrap:wrap}
.vw-pack-export-label{order:1}
.vw-pack-export-path{order:2;flex:1 1 100%;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere}
.vw-pack-export-copy{order:3}
}
/* Topic center layout refinements. */
.vw-topics{gap:12px;padding:10px 22px 30px}
.vw-tc-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:14px 28px}
.vw-tc-head .vw-head-main{min-width:0}
.vw-tc-head h1{margin-top:0}
.vw-tc-sub{display:-webkit-box;max-width:780px;margin-top:6px;overflow:hidden;line-height:20px;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.vw-tc-head-actions{align-self:start;justify-content:flex-end;max-width:100%;padding-top:1px}
.vw-tc-head-actions .vw-ghost{height:34px}
.vw-tc-interval{height:34px}
.vw-tc-pill{height:22px;line-height:22px;padding:0 9px}
.vw-tc-stamp{max-width:180px;overflow:hidden;text-overflow:ellipsis}
.vw-tc-lanes{min-height:22px}
.vw-tc-lanes-label{font-weight:500}
.vw-tc-scope{grid-template-columns:104px minmax(0,1fr);gap:8px 14px;padding:12px 14px 10px}
.vw-tc-scope .vw-tc-step{align-self:stretch;justify-content:flex-start;min-height:44px;padding:0 10px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);font-weight:500}
.vw-tc-step i{flex:none;width:20px;height:20px;font-size:11px;font-style:normal;font-weight:600}
.vw-tc-step span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.vw-tc-ask-main{height:44px;padding:0 12px}
.vw-tc-ask-label{color:var(--vw-accent);font-weight:500}
.vw-tc-ask-main input{font-size:14px}
.vw-tc-ask .vw-tc-scan{height:44px;padding:0 20px}
.vw-tc-ask-foot{gap:12px}
.vw-tc-board-head{gap:9px;padding-top:2px}
.vw-tc-filters{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px;min-width:0}
.vw-tc-filters>.vw-tc-step{align-self:center}
.vw-tc-chips{min-width:0}
.vw-tc-board-meta{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto);align-items:center;gap:6px 14px;padding:0 4px;min-width:0}
.vw-tc-board-hint{min-width:0;color:var(--vw-ink-4);font-size:10.5px;line-height:15px}
.vw-tc-current{justify-self:end;max-width:min(460px,48%);min-width:0;overflow:hidden;padding:3px 8px;border-radius:6px;background:var(--vw-hover);color:var(--vw-ink-4);font-size:11px;line-height:16px;text-align:right;text-overflow:ellipsis;white-space:nowrap}
.vw-tc-body{grid-template-columns:minmax(0,1fr) minmax(340px,370px);gap:16px}
.vw-tc-list{gap:9px}
.vw-tc-list-head{padding-bottom:2px}
.vw-tc-item{grid-template-columns:minmax(0,1fr) 60px;gap:8px}
.vw-tc-row{grid-template-columns:28px 86px minmax(0,1fr) 58px;gap:10px;padding:11px 12px 11px 8px;min-height:82px}
.vw-tc-rank{font-size:19px}
.vw-tc-thumb{width:86px;border-radius:8px}
.vw-tc-row-title{font-size:14px;line-height:20px}
.vw-tc-meta{gap:7px;font-size:10.5px}
.vw-tc-heat b{font-size:18px}
.vw-tc-make{border-radius:10px}
.vw-tc-make-in em{font-size:10.5px}
.vw-tc-detail{top:10px;max-height:calc(100vh - 182px);padding:16px 16px 14px;border-top:2px solid color-mix(in srgb,var(--vw-accent) 65%,transparent)}
.vw-tc-detail-head h2{font-size:17px;line-height:24px}
.vw-tc-why{font-size:12.5px;line-height:20px}
.vw-tc-sec{gap:8px}
.vw-tc-legacy{margin-top:2px}
@container vw (max-width:900px){
  .vw-tc-head{display:flex;flex-direction:column;gap:10px}
  .vw-tc-head-actions{justify-content:flex-start}
  .vw-tc-sub{max-width:none}
  .vw-tc-lane-toggle{margin-left:0}
  .vw-tc-body{grid-template-columns:minmax(0,1fr)}
  .vw-tc-detail{position:static;max-height:none}
}
@container vw (max-width:620px){
  .vw-topics{padding:8px 14px 24px}
  .vw-tc-head-actions{align-items:stretch}
  .vw-tc-head-actions .vw-tc-stamp{flex-basis:100%;max-width:none}
  .vw-tc-scope{grid-template-columns:88px minmax(0,1fr);padding:10px}
  .vw-tc-ask-main{height:42px}
  .vw-tc-ask .vw-tc-scan{height:40px}
  .vw-tc-filters{grid-template-columns:auto minmax(0,1fr);gap:10px}
  .vw-tc-board-meta{grid-template-columns:minmax(0,1fr);gap:5px;padding:0 2px}
  .vw-tc-lane-panel{grid-template-columns:minmax(0,1fr)}
  .vw-tc-current{justify-self:start;max-width:100%;text-align:left}
  .vw-tc-row{grid-template-columns:26px 72px minmax(0,1fr);gap:8px}
  .vw-tc-thumb{width:72px}
  .vw-tc-heat{grid-column:1/-1}
}
@media (prefers-reduced-motion:reduce){.vw-root *,.vw-root *::before,.vw-root *::after{animation:none!important;transition:none!important}}
body:not([data-ds-dark-theme]) .vw-ambient i{opacity:.55}
.vw-asset[data-select="true"]{cursor:pointer}
.vw-asset[data-select="true"]:focus-visible{outline:2px solid var(--vw-accent);outline-offset:2px}
.vw-asset[data-select="true"] .vw-type{left:30px}
.vw-asset[data-picked="true"]{background:color-mix(in srgb,var(--vw-primary) 7%,var(--vw-card));box-shadow:inset 0 0 0 1.5px var(--vw-primary)}
.vw-asset[data-picked="true"]:hover{box-shadow:inset 0 0 0 1.5px var(--vw-primary),var(--dsw-elevation-prominent)}
.vw-pick{position:absolute;left:6px;top:6px;z-index:3;display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(8px);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 30%,transparent);color:transparent;transition:background .15s,color .15s}
.vw-asset[data-picked="true"] .vw-pick{background:var(--vw-primary);color:var(--vw-on-primary);box-shadow:none}
.vw-lib-bulk{display:flex;align-items:center;gap:12px;flex:1 0 100%;flex-wrap:wrap;padding:9px 12px;border-radius:12px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line)}
.vw-lib-bulk .vw-bulk-count{font-size:12.5px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.vw-lib-bulk button{height:30px;font-size:12px}
.vw-bulk-del{color:var(--vw-error);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-error) 38%,transparent)}
.vw-bulk-del:disabled{opacity:.4}
.vw-bulk-files{display:inline-flex;align-items:center;gap:6px;color:var(--vw-ink-2);font-size:12px;white-space:nowrap;cursor:pointer}
.vw-bulk-files input{width:15px;height:15px;margin:0;accent-color:var(--vw-primary)}
.vw-lib-bulk .vw-bulk-hint{color:var(--vw-ink-4);font-size:10.5px;line-height:15px}
@container vw (max-width:620px){.vw-lib-bulk{gap:8px;padding:8px 10px}.vw-lib-bulk .vw-bulk-hint{flex-basis:100%}}
.vw-insp{display:flex;flex-direction:column;gap:14px;min-height:100%;padding:6px 26px 32px}
.vw-insp-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:0 0 2px}
.vw-insp-head h1{margin-top:5px;font-size:30px;line-height:38px;font-weight:300;letter-spacing:-.02em}
.vw-insp-head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vw-insp-head-actions .vw-ghost{height:32px;font-size:12px}
.vw-insp-live{display:inline-flex;align-items:center;gap:6px;color:var(--vw-ink-3);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.vw-insp-live::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--vw-accent);animation:vw-breathe 1.4s ease-in-out infinite}
.vw-insp-add{display:flex;align-items:center;gap:8px}
.vw-insp-addbox{flex:1;display:flex;align-items:center;gap:8px;min-width:0;height:40px;padding:0 12px;border-radius:12px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-4);transition:box-shadow .18s,color .18s}
.vw-insp-addbox:focus-within{box-shadow:inset 0 0 0 1px var(--vw-accent);color:var(--vw-accent)}
.vw-insp-addbox input{flex:1;min-width:0;height:100%;border:0;background:none;outline:0;color:var(--vw-ink);font-size:13px}
.vw-insp-add .vw-primary{height:40px;border-radius:12px;padding:0 20px;font-size:13px}
.vw-insp-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.vw-insp-tools .vw-searchbox{flex:0 1 260px;height:34px}
.vw-insp-tools .vw-seg button{height:26px;line-height:26px;font-size:12px}
.vw-insp-tools .vw-select select{height:32px;font-size:12px}
.vw-insp-tools .vw-ghost{height:32px;font-size:12px}
.vw-insp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;align-items:start}
.vw-insp-card{position:relative;display:flex;flex-direction:column;min-width:0;border-radius:var(--vw-r-xl);background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line),var(--dsw-elevation-soft);overflow:hidden;transition:transform .3s var(--vw-ease),box-shadow .3s var(--vw-ease)}
.vw-insp-card:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 .5px var(--vw-line-strong),var(--dsw-elevation-prominent)}
.vw-insp-card[data-status=failed],.vw-insp-card[data-status=cancelled]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vw-error) 40%,transparent)}
.vw-insp-open{display:flex;flex-direction:column;width:100%;min-width:0;padding:0;text-align:left}
.vw-insp-cover{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:16/9;margin:6px 6px 0;border-radius:15px;overflow:hidden;background:radial-gradient(120% 120% at 18% 0%,color-mix(in srgb,var(--vw-accent) 14%,transparent),transparent 70%),var(--vw-card);color:var(--vw-ink-4)}
.vw-insp-cover>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .6s var(--vw-ease)}
.vw-insp-card:hover .vw-insp-cover>img{transform:scale(1.025)}
.vw-insp-cover::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,color-mix(in srgb,var(--vw-media) 18%,transparent),transparent 34%,transparent 70%,color-mix(in srgb,var(--vw-media) 28%,transparent))}
.vw-insp-badge,.vw-insp-dur{position:absolute;z-index:3;height:20px;line-height:20px;border-radius:999px;background:color-mix(in srgb,var(--vw-media) 62%,transparent);backdrop-filter:blur(10px) saturate(140%);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-on-media) 16%,transparent);color:color-mix(in srgb,var(--vw-on-media) 88%,transparent);font-size:10.5px;white-space:nowrap}
.vw-insp-badge{left:8px;top:8px;padding:0 8px}
.vw-insp-dur{right:8px;bottom:8px;padding:0 7px;font-variant-numeric:tabular-nums}
.vw-insp-state{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--vw-media) 46%,transparent);backdrop-filter:blur(2px);color:var(--vw-on-media);font-size:12px}
.vw-insp-prog{position:absolute;left:0;right:0;bottom:0;z-index:3;display:block;height:3px;background:color-mix(in srgb,var(--vw-on-media) 20%,transparent)}
.vw-insp-prog>i{display:block;height:100%;background:var(--vw-on-media);transition:width .25s linear}
.vw-insp-body{display:flex;flex-direction:column;gap:6px;min-width:0;padding:10px 13px 12px}
.vw-insp-title{font-size:13px;line-height:19px;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vw-insp-meta{font-size:11px;line-height:16px;color:var(--vw-ink-4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-insp-chips{display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.vw-insp-chip{height:20px;max-width:100%;padding:0 7px;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:10.5px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-insp-chip[data-kind=pet]{background:color-mix(in srgb,var(--vw-accent) 12%,transparent);color:var(--vw-accent);box-shadow:none}
.vw-insp-summary{margin:0;font-size:12px;line-height:18px;color:var(--vw-ink-2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.vw-insp-err{font-size:11px;line-height:16px;color:var(--vw-error)}
.vw-insp-fun{display:flex;align-items:center;gap:6px;min-width:0;padding-top:6px;border-top:.5px solid var(--vw-line);color:var(--vw-ink-3);font-size:11px;line-height:16px}
.vw-insp-fun b{flex:none;color:var(--vw-hot);font-weight:500}
.vw-insp-fun span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vw-insp-foot{display:flex;align-items:center;gap:6px;padding:0 13px 10px}
.vw-insp-foot .vw-ghost{height:26px;padding:0 9px;font-size:11px}
.vw-dialog.vw-insp-dialog{width:min(900px,100%)}
.vw-dialog.vw-insp-dialog>header h2{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-insp-detail{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;padding:14px 18px 16px;overflow:auto;overscroll-behavior:contain}
.vw-insp-video{width:100%;max-height:min(46vh,460px);aspect-ratio:16/9;border-radius:14px;background:var(--vw-media);object-fit:contain}
.vw-insp-video-empty{display:flex;align-items:center;justify-content:center;color:color-mix(in srgb,var(--vw-on-media) 72%,transparent);font-size:12px}
.vw-insp-detail-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;color:var(--vw-ink-3);font-size:12px;line-height:18px}
.vw-insp-detail-meta a{display:inline-flex;align-items:center;gap:4px;color:var(--vw-accent);text-decoration:none}
.vw-insp-detail-meta a:hover{text-decoration:underline}
.vw-insp-sec{display:flex;flex-direction:column;gap:8px}
.vw-insp-sec h3{margin:0;font-size:11px;line-height:16px;font-weight:500;color:var(--vw-ink-4);letter-spacing:.04em}
.vw-insp-sec p{margin:0;font-size:13px;line-height:21px;color:var(--vw-ink-2)}
.vw-insp-points{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.vw-insp-point{display:grid;grid-template-columns:56px minmax(0,1fr);gap:10px;align-items:start}
.vw-insp-time{display:inline-flex;align-items:center;justify-content:center;height:24px;min-width:52px;padding:0 7px;border-radius:7px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-2);font-size:11px;font-variant-numeric:tabular-nums}
button.vw-insp-time:hover{background:var(--vw-hover);color:var(--vw-ink)}
.vw-insp-time-off{color:var(--vw-ink-4)}
.vw-insp-point-body{display:flex;flex-direction:column;gap:2px;min-width:0}
.vw-insp-point-body b{font-size:13px;line-height:20px;font-weight:500}
.vw-insp-point-body p{font-size:12px;line-height:19px;color:var(--vw-ink-3)}
.vw-insp-point-body p.vw-insp-craft{color:var(--vw-ink-2)}
.vw-insp-detail-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding-top:12px;border-top:.5px solid var(--vw-line)}
.vw-insp-detail-actions .vw-ghost,.vw-insp-detail-actions .vw-danger{height:32px;padding:0 12px;border-radius:999px;font-size:12px}
.vw-dialog.vw-insp-import-dialog{width:min(560px,100%)}
.vw-insp-import{gap:12px}
.vw-insp-import textarea{min-height:150px;resize:vertical}
.vw-insp-file-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.vw-insp-file{position:relative;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 11px;border-radius:999px;font-size:12px;cursor:pointer}
.vw-insp-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.vw-insp-file-row .vw-note{flex:1;min-width:0}
.vw-insp-xlink{display:inline-flex;align-items:center;gap:4px;margin-left:auto;color:var(--vw-accent);font-size:12px;text-decoration:none;white-space:nowrap}
.vw-insp-xlink:hover{text-decoration:underline}
.vw-insp-import footer{padding-top:8px}
.vw-dialog.vw-xsync-dialog{width:min(940px,100%);height:min(760px,100%);max-height:100%;isolation:isolate}
.vw-xsync{flex:1 1 0;min-height:0;min-width:0;display:flex;flex-direction:column;gap:12px;padding:14px 18px 16px;overflow:hidden}
.vw-xsync-controls{flex:none;display:flex;flex-direction:column;gap:10px;min-width:0}
.vw-xsync-hint{margin:0}
.vw-xsync-row{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;min-width:0}
.vw-xsync-row-bottom{align-items:center}
.vw-xsync-field{display:flex;flex-direction:column;gap:5px;flex:1 1 150px;min-width:0}
.vw-xsync-source,.vw-xsync-limit{flex:0 1 auto}
.vw-xsync-label{font-size:11px;line-height:16px;color:var(--vw-ink-4);white-space:nowrap}
.vw-xsync-field input{width:100%;height:34px;padding:0 10px;border:0;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink);font-size:12.5px;outline:0}
.vw-xsync-field input:focus{box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-xsync-field input:disabled{opacity:.6}
.vw-xsync-source .vw-seg button,.vw-xsync-limit .vw-seg button{display:inline-flex;align-items:center;gap:5px;height:34px;line-height:34px;font-size:12px}
.vw-xsync-n{margin-left:3px;color:var(--vw-ink-4);font-size:10.5px;line-height:16px;font-variant-numeric:tabular-nums}
.vw-xsync-status button,.vw-xsync-theme button{display:inline-flex;align-items:center;gap:2px}
.vw-xsync-last{margin-left:2px}
.vw-xsync-notice{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--vw-hot) 10%,transparent);color:var(--vw-ink-2);font-size:12px;line-height:18px}
.vw-xsync-notice .vw-ghost{margin-left:auto;height:26px;font-size:11px}
.vw-xsync-notice.vw-xinstall{flex-wrap:wrap}
.vw-xinstall-copy{display:flex;flex-direction:column;gap:1px;flex:1 1 auto;min-width:0}
.vw-xinstall-copy small{color:var(--vw-ink-4);font-size:11px;line-height:15px}
.vw-xinstall-bar{position:relative;flex:0 0 100%;height:2px;border-radius:2px;overflow:hidden;background:color-mix(in srgb,var(--vw-ink-4) 22%,transparent)}
.vw-xinstall-bar i{position:absolute;inset:0 auto 0 0;width:38%;border-radius:2px;background:var(--vw-accent);animation:vw-sweep 1.4s ease-in-out infinite alternate}
.vw-xsync-listwrap{flex:1 1 0;min-height:0;min-width:0;display:flex;flex-direction:column;gap:9px;overflow:hidden}
.vw-xsync-tools{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.vw-xsync-tools .vw-searchbox{flex:0 1 240px;height:32px}
.vw-xsync-tools .vw-seg button{height:26px;line-height:26px;font-size:11.5px}
.vw-xsync-tools .vw-ghost{height:30px;font-size:11.5px}
.vw-xsync-count{font-size:11.5px;white-space:nowrap;font-variant-numeric:tabular-nums}
.vw-xsync-list{flex:1 1 0;min-height:0;min-width:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-gutter:stable;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;gap:10px;align-content:start;padding:2px 2px 4px}
.vw-xsync-more{grid-column:1/-1;justify-self:center;height:32px;padding:0 14px;border-radius:999px;font-size:12px}
.vw-xcand{position:relative;display:flex;min-width:0;border-radius:14px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line);overflow:hidden;transition:background .16s,box-shadow .16s}
.vw-xcand:hover{box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
.vw-xcand[data-picked=true]{background:color-mix(in srgb,var(--vw-accent) 7%,var(--vw-layer-1));box-shadow:inset 0 0 0 1px var(--vw-accent)}
.vw-xcand[data-status=imported]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--vw-accent) 26%,var(--vw-line))}
.vw-xcand[data-status=ignored]{opacity:.72}
.vw-xcand[data-status=ignored]:hover{opacity:1}
.vw-xcand-pick{position:absolute;left:7px;top:7px;z-index:3;display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;background:color-mix(in srgb,var(--vw-media) 72%,transparent);color:var(--vw-on-media);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vw-on-media) 48%,transparent)}
.vw-xcand[data-picked=true] .vw-xcand-pick{background:var(--vw-accent);color:var(--vw-on-primary);box-shadow:none}
.vw-xcand-open{flex:1;min-width:0;display:flex;gap:10px;padding:8px;text-align:left}
.vw-xcand-thumb{position:relative;flex:none;width:124px;aspect-ratio:16/10;border-radius:10px;overflow:hidden;background:var(--vw-media);color:var(--vw-ink-4);display:flex;align-items:center;justify-content:center}
.vw-xcand-thumb>img{width:100%;height:100%;object-fit:cover}
.vw-xcand-dur{position:absolute;right:5px;bottom:5px;height:18px;padding:0 5px;border-radius:5px;background:color-mix(in srgb,var(--vw-media) 64%,transparent);color:var(--vw-on-media);font-size:10px;line-height:18px;font-variant-numeric:tabular-nums}
.vw-xcand-match{position:absolute;left:5px;bottom:5px;height:18px;padding:0 6px;border-radius:999px;background:color-mix(in srgb,var(--vw-accent) 88%,var(--vw-media));color:var(--vw-on-primary);font-size:10px;line-height:18px}
.vw-xcand-new{position:absolute;right:5px;top:5px;height:18px;padding:0 6px;border-radius:999px;background:var(--vw-primary);color:var(--vw-on-primary);font-size:10px;line-height:18px;font-weight:500}
.vw-xcand-state{position:absolute;left:5px;top:5px;height:18px;padding:0 6px;border-radius:999px;font-size:10px;line-height:18px;font-weight:500}
.vw-xcand-state[data-status=imported]{background:color-mix(in srgb,var(--vw-accent) 88%,var(--vw-media));color:var(--vw-on-primary)}
.vw-xcand-state[data-status=ignored]{background:color-mix(in srgb,var(--vw-media) 70%,transparent);color:var(--vw-on-media)}
.vw-xcand-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;padding-right:22px}
.vw-xcand[data-status=ignored] .vw-xcand-body{padding-right:52px}
.vw-xcand-text{font-size:12.5px;line-height:18px;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.vw-xcand-author,.vw-xcand-meta{font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vw-xcand-author{color:var(--vw-ink-3)}
.vw-xcand-meta{color:var(--vw-ink-4)}
.vw-xcand-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px;max-height:22px;overflow:hidden}
.vw-xcand-tags span,.vw-xcand-tags em{height:20px;padding:0 6px;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--vw-line);color:var(--vw-ink-3);font-size:10px;font-style:normal;line-height:20px;white-space:nowrap}
.vw-xcand-tags em{background:color-mix(in srgb,var(--vw-accent) 12%,transparent);color:var(--vw-accent);box-shadow:none}
.vw-xcand-link{position:absolute;right:7px;top:7px;display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:8px;background:var(--vw-card);color:var(--vw-ink-3);box-shadow:inset 0 0 0 .5px var(--vw-line);opacity:.86;transition:opacity .15s,color .15s}
.vw-xcand-link:hover{opacity:1;color:var(--vw-accent)}
.vw-xcand-restore{position:absolute;right:7px;bottom:7px;height:22px;padding:0 8px;border-radius:999px;background:var(--vw-card);color:var(--vw-ink-2);box-shadow:inset 0 0 0 .5px var(--vw-line);font-family:inherit;font-size:10.5px;line-height:22px;cursor:pointer;transition:color .15s,box-shadow .15s}
.vw-xcand-restore:hover{color:var(--vw-accent);box-shadow:inset 0 0 0 .5px var(--vw-accent)}
.vw-xsync-foot{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:.5px solid var(--vw-line)}
.vw-xsync-foot .vw-primary,.vw-xsync-foot .vw-ghost{height:32px;border-radius:999px;font-size:12px}
.vw-xsync-hidden{font-size:10.5px;line-height:16px}
.vw-xsync-empty{gap:8px;padding:48px 20px}
.vw-xsync-empty .vw-xinstall-bar{flex:none;width:140px;height:2px;margin-bottom:2px}
.vw-xsync-empty small{font-size:12px;line-height:18px}
.vw-xsync-empty-actions{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:2px}
.vw-xsync-empty-actions .vw-ghost{height:30px;padding:0 12px;border-radius:999px;font-size:11.5px}
@container (max-width:680px){
  .vw-xsync{padding:12px}
  .vw-xsync-list{grid-template-columns:minmax(0,1fr)}
  .vw-xsync-tools .vw-searchbox{flex-basis:100%;max-width:none}
}
@container (max-width:440px){
  .vw-xcand-thumb{width:96px}
  .vw-xsync-row{align-items:stretch}
  .vw-xsync-field,.vw-xsync-source,.vw-xsync-limit{flex-basis:100%}
}
@media (max-height:620px){
  .vw-xsync{gap:8px;padding:10px 14px 12px}
  .vw-xsync-controls{gap:7px}
  .vw-xsync-listwrap{gap:7px}
  .vw-xsync-hint{display:none}
}
@container vw (max-width:900px){
  .vw-insp{padding:0 16px 28px}
  .vw-insp-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))}
}
@container vw (max-width:620px){
  .vw-insp-head{flex-direction:column;align-items:flex-start;gap:10px}
  .vw-insp-tools .vw-searchbox{flex-basis:100%;max-width:none}
  .vw-insp-add .vw-primary{padding:0 14px}
  .vw-insp-point{grid-template-columns:52px minmax(0,1fr);gap:8px}
}
`


    function ensureStyle() {
      if (document.getElementById(CSS_ID)) return
      const style = document.createElement('style')
      style.id = CSS_ID
      style.textContent = CSS
      document.head.appendChild(style)
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, COPY), 'video-workbench: locale')
      const t = ctx.locale.bind(NS)
      const service = ctx.desktopWorkbenches
      ctx.effect(() => {
        ensureStyle()
        return () => document.getElementById(CSS_ID)?.remove()
      }, 'video-workbench: style')
      function BusinessPanel(props) {
        return h(Panel, { ...props, ctx, t })
      }
      ctx.effect(() => ctx.desktopWorkbenches.register({
        title: COPY.zh.title,
        titleEn: COPY.en.title,
        description: COPY.zh.description,
        descriptionEn: COPY.en.description,
        panelTitle: COPY.zh.title,
        icon: '🎬',
        customFrame: true,
        headerLayout: 'compact'
      }, BusinessPanel), 'video-workbench: register')
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: SIDEBAR_ID, inject: () => ({ ctx, service, t })
      }, SidebarLauncher))
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: SIDEBAR_ID, order: 5.6, label: () => t('title'), inject: () => ({ ctx, service })
      }, SidebarIcon))
    }

    return { apply, buildTopicsHtml, inject: ['desktopWorkbenches', 'locale', 'slots', 'uiWorkspace', 'layout'] }
  }
})
