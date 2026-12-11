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
        nav: '工作台导航', 'tab.board': '看板', 'tab.library': '素材', 'tab.studio': '剪辑', inProgress: '进行中',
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
        dir: '下载位置', chooseDir: '选择文件夹', schedule: '每天自动扫描', time: '时间', browser: '浏览器 Cookie',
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
        'error.WATCH_INVALID': '检查一下数字和名称。',
        'error.BILIBILI_RATE_LIMITED': 'B 站限流了，过一会儿再试。',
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
        'error.RENDER_FAILED': '剪辑失败，可以重试。'
      },
      en: {
        title: 'Video Workbench',
        description: 'Watch Bilibili by keyword, rank by growth and play-to-follower ratio, read subtitle-based summaries, then download and re-cut the videos you pick.',
        'sidebar.opening': 'Opening the video workbench…',
        nav: 'Workbench navigation', 'tab.board': 'Board', 'tab.library': 'Library', 'tab.studio': 'Studio', inProgress: 'In progress',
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
        dir: 'Download folder', chooseDir: 'Choose folder', schedule: 'Scan daily', time: 'Time', browser: 'Browser cookies',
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
        'error.WATCH_INVALID': 'Check the numbers and the name.',
        'error.BILIBILI_RATE_LIMITED': 'Bilibili is rate limiting. Try again later.',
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
        'error.RENDER_FAILED': 'Re-cut failed. You can retry.'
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
      trash: 'M5 7h14M9 7V5h6v2M7 7l1 12h8l1-12M10 11v4M14 11v4'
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
      return { view, load, busy, downloading, rendering }
    }

    function Toast({ toast }) {
      if (!toast) return null
      return h('div', { className: 'vw-toast', role: 'status' }, toast)
    }

    const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

    function Dialog({ title, closeLabel, onClose, children, wide, tall, initialFocus }) {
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
        h('div', { className: `vw-dialog${wide ? ' vw-wide' : ''}${tall ? ' vw-tall' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1, ref, 'data-dsh-no-drag': '' },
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
    function Seg({ label, value, options, onChange }) {
      return h('div', { className: 'vw-seg', role: 'group', 'aria-label': label },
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
        maxFans: watch?.maxFans ?? 50000, days: watch?.days ?? 7, tags: (watch?.tags || []).join(', '), tagMode: watch?.tagMode || 'any',
        exclude: (watch?.exclude || []).join(', '), pages: watch?.pages ?? 2,
        minEngagement: watch?.minEngagement ? watch.minEngagement * 100 : 0,
        minFavoriteRate: watch?.minFavoriteRate ? watch.minFavoriteRate * 100 : 0,
        minPlayFan: watch?.minPlayFan ?? 0, minDuration: watch?.minDuration ?? 0, maxDuration: watch?.maxDuration ?? 0,
        copyright: watch?.copyright || 'any', minFans: watch?.minFans ?? 0, excludeOrg: watch?.excludeOrg === true,
        maxAgeHours: watch?.maxAgeHours ?? 0, seenMode: watch?.seenMode || 'show'
      }))
      const [open, setOpen] = useState({ basic: true, content: false, audience: false })
      const [error, setError] = useState(null)
      const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
      const flip = key => setOpen(current => ({ ...current, [key]: !current[key] }))
      const counts = {
        basic: [form.minPlay > 0, form.maxFans > 0, form.minFans > 0, form.tags.trim() !== '', form.exclude.trim() !== ''].filter(Boolean).length,
        content: [form.minEngagement > 0, form.minFavoriteRate > 0, form.minPlayFan > 0, form.minDuration > 0, form.maxDuration > 0, form.copyright !== 'any'].filter(Boolean).length,
        audience: [form.excludeOrg, form.maxAgeHours > 0, form.seenMode === 'skip'].filter(Boolean).length
      }
      const split = value => value.split(/[,，、\n]/).map(part => part.trim()).filter(Boolean)
      const number = (value, maximum = 1e10) => Math.max(0, Math.min(maximum, Math.round(Number(value) || 0)))
      return h(Dialog, { title: watch ? t('editWatch') : t('addWatch'), closeLabel: t('close'), onClose, tall: true, wide: true },
        h('form', { className: 'vw-form vw-form-tall', onSubmit: async event => {
          event.preventDefault()
          setError(null)
          const minDuration = number(form.minDuration, 86400)
          const maxDuration = number(form.maxDuration, 86400)
          const minFans = number(form.minFans)
          const maxFans = number(form.maxFans)
          if ((maxDuration && maxDuration < minDuration) || (minFans && maxFans && maxFans < minFans)) { setError('WATCH_INVALID'); return }
          try {
            await onSave({
              name: form.name, keywords: split(form.keywords), minPlay: number(form.minPlay),
              maxFans, days: Number(form.days), tags: split(form.tags), tagMode: form.tagMode,
              exclude: split(form.exclude), pages: Number(form.pages),
              minEngagement: rateValue(form.minEngagement), minFavoriteRate: rateValue(form.minFavoriteRate),
              minPlayFan: number(form.minPlayFan, 100000), minDuration, maxDuration,
              copyright: form.copyright, minFans, excludeOrg: form.excludeOrg,
              maxAgeHours: number(form.maxAgeHours, 720), seenMode: form.seenMode
            })
          } catch (failure) { setError(failure.code) }
        } },
        h('div', { className: 'vw-form-scroll' },
          h(Fold, { title: t('watch.basic'), count: counts.basic, open: open.basic, onToggle: () => flip('basic') },
            h(Field, { label: t('name'), wide: true }, h('input', { value: form.name, maxLength: 40, onChange: event => update('name', event.target.value) })),
            h(Field, { label: t('keywords'), wide: true }, h('textarea', {
              rows: 2, value: form.keywords, placeholder: t('kwPlaceholder'),
              ref: node => { if (node && !node.dataset.focused) { node.dataset.focused = '1'; node.focus({ preventScroll: true }) } },
              onChange: event => update('keywords', event.target.value)
            })),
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
            h(Field, { label: t('pages') },
              h(Seg, {
                label: t('pages'), value: form.pages, onChange: value => update('pages', value),
                options: [1, 2, 3, 4, 5].map(page => [page, String(page)])
              })),
            h(Field, { label: t('tags'), wide: true },
              h('div', { className: 'vw-inline' },
                h('input', { value: form.tags, placeholder: t('tagPlaceholder'), onChange: event => update('tags', event.target.value) }),
                h(Seg, {
                  label: t('tagMode'), value: form.tagMode, onChange: value => update('tagMode', value),
                  options: [['any', t('tagAny')], ['all', t('tagAll')]]
                }))),
            h(Field, { label: t('exclude'), wide: true }, h('input', { value: form.exclude, onChange: event => update('exclude', event.target.value) }))),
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

    function Settings({ t, ctx, data, onSave, onClose }) {
      const [dir, setDir] = useState(data.settings.downloadDir || '')
      const [enabled, setEnabled] = useState(Boolean(data.settings.schedule.enabled))
      const [time, setTime] = useState(data.settings.schedule.time || '09:00')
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
          h('label', { className: 'vw-switch-row' }, h('span', null, t('schedule')),
            h('input', { type: 'checkbox', role: 'switch', checked: enabled, onChange: event => setEnabled(event.target.checked) })),
          h('div', { className: 'vw-row' },
            h(Field, { label: t('time') }, h('input', { type: 'time', value: time, disabled: !enabled, onChange: event => setTime(event.target.value) }))),
          h(Field, { label: t('browser') }, h(Select, { value: browser, onChange: event => setBrowser(event.target.value) },
            BROWSERS.map(name => h('option', { key: name, value: name }, name === 'none' ? t('browserNone') : name)))),
          h('label', { className: 'vw-switch-row' }, h('span', null, t('pageFallback')),
            h('input', { type: 'checkbox', role: 'switch', checked: pageFallback, onChange: event => setPageFallback(event.target.checked) })),
          h('p', { className: 'vw-note' }, tools.ytDlp && tools.ffmpeg
            ? t('toolsOk')
            : t('toolsMissing', { name: [!tools.ytDlp ? 'yt-dlp' : null, !tools.ffmpeg ? 'ffmpeg' : null].filter(Boolean).join(', ') })),
          error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('saveFailed'))) : null,
          h('footer', null,
            h('span', { className: 'vw-grow' }),
            h('button', { type: 'button', className: 'vw-ghost', onClick: onClose }, t('cancel')),
            h('button', { type: 'button', className: 'vw-primary', disabled: busy, onClick: async () => {
              setBusy(true)
              setError(null)
              try { await onSave({ downloadDir: dir || null, schedule: { enabled, time }, browserCookies: browser, pageFallback }) } catch (failure) { setError(failure.code) } finally { setBusy(false) }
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

    const TABS = ['board', 'library', 'studio']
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
      return { view, load }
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

    function TopNav({ t, tab, onTab, counts, pulses, runnerLabel, account, onAccounts, onSettings, action }) {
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
        runnerLabel ? h('span', { className: 'vw-runner', role: 'status' }, h('i', null), h('span', null, runnerLabel)) : null,
        h('span', { className: 'vw-grow' }),
        h('button', { className: `vw-account${account ? ' vw-signed' : ''}`, onClick: onAccounts, 'aria-label': t('accounts'), title: t('accounts'), 'data-dsh-no-drag': '' },
          account ? h(Avatar, { account, size: 24 }) : h('span', { className: 'vw-avatar vw-avatar-empty', style: { width: 24, height: 24 } }, h(Icon, { name: 'user', size: 13 })),
          h('span', { className: 'vw-account-name' }, account ? account.name : t('signIn'))),
        h('button', { className: 'vw-icon', onClick: onSettings, 'aria-label': t('settings'), title: t('settings'), 'data-dsh-no-drag': '' }, h(Icon, { name: 'gear', size: 16 })),
        action)
    }

    function WatchRail({ t, watches, watchId, total, accounts, platforms, settings, tools, onPick, onEdit, onAdd, onAccounts }) {
      const ruleText = watch => [
        t('ruleMinPlay', { value: compact(watch.minPlay || 0) }),
        watch.maxFans ? t('ruleMaxFans', { value: compact(watch.maxFans) }) : null,
        t('days7', { n: watch.days })
      ].filter(Boolean)
      const footText = watch => {
        if (watch.lastRun) return h(React.Fragment, null, h('span', null, clock(watch.lastRun.at)), h('b', null, t('freshBadge', { count: watch.lastRun.fresh?.length ?? 0 })))
        if (watch.lastAttempt?.status === 'failed') {
          return h('span', { className: 'vw-bad' }, watch.lastAttempt.error === 'BILIBILI_VERIFY' ? t('needVerify') : t('failed', { code: watch.lastAttempt.error }))
        }
        return h('span', null, t('never'))
      }
      const schedule = settings?.schedule?.enabled ? t('scheduledOn', { time: settings.schedule.time }) : t('scheduleOff')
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
          h('p', null, schedule),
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

    function AssetCard({ t, item, onOpen, onAction }) {
      const done = item.status === 'done'
      const active = isActive(item)
      const failed = !done && !active
      const missing = done && item.exists === false
      const meta = [item.author, Number.isFinite(item.fans) ? t('fansShort', { count: compact(item.fans) }) : null].filter(Boolean).join(' · ')
      const thumb = h(Thumb, { item },
        h('span', { className: `vw-type${item.kind === 'source' ? ' vw-type-raw' : ''}` }, t(item.kind === 'render' ? 'libRenders' : 'libSources')),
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
      return h('article', { className: 'vw-asset', 'data-asset': item.id, 'data-kind': item.kind, 'data-status': item.status },
        done && !missing ? h('button', { type: 'button', className: 'vw-asset-main', onClick: () => onOpen(item), 'aria-label': `${t('player')} · ${item.title || item.id}` }, thumb, info)
          : h('div', { className: 'vw-asset-main' }, thumb, info),
        active ? h('div', { className: 'vw-asset-prog' },
          h('i', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent(item.progress), 'aria-label': item.title || item.id }, h('b', { style: { width: `${percent(item.progress)}%` } })),
          h('button', { type: 'button', className: 'vw-asset-act', onClick: () => onAction(item, 'cancel'), 'aria-label': t('cancelDownload'), title: t('cancelDownload') }, h(Icon, { name: 'close', size: 12 }))) : null,
        failed && canRetry(item) ? h('div', { className: 'vw-asset-prog' },
          h('span', { className: 'vw-grow' }),
          h('button', { type: 'button', className: 'vw-ghost vw-asset-retry', onClick: () => onAction(item, 'retry') }, h(Icon, { name: 'refresh', size: 12 }), t('retry'))) : null)
    }

    function LibraryView({ t, lib, error, dir, onOpen, onAction, onClear, onStudio, onBoard }) {
      const [query, setQuery] = useState('')
      const [kind, setKind] = useState('all')
      const items = lib.items
      const stats = lib.stats
      const needle = query.trim().toLocaleLowerCase()
      const visible = items.filter(item => (kind === 'all' || (kind === 'sources' ? item.kind === 'source' : item.kind === 'render'))
        && (!needle || [item.title, item.author, item.bvid, fileName(item.file)].join('\n').toLocaleLowerCase().includes(needle)))
      const active = visible.filter(item => item.status !== 'done')
      const done = visible.filter(item => item.status === 'done')
      const recent = items.filter(item => item.status === 'done' && item.exists !== false).slice(0, 3)
      const latestSource = items.find(item => item.kind === 'source' && item.status === 'done' && item.exists !== false)
      const clearable = items.some(item => item.kind === 'source' && item.status !== 'queued' && item.status !== 'running')
      const group = (label, list) => list.length ? h('section', { className: 'vw-lib-group', 'data-group': label },
        h('h2', { className: 'vw-lib-group-label' }, h('span', null, t(label === 'active' ? 'groupActive' : 'groupDone')), h('em', null, String(list.length))),
        h('div', { className: 'vw-asset-grid' }, list.map(item => h(AssetCard, { key: `${item.kind}-${item.id}`, t, item, onOpen, onAction })))) : null
      return h('div', { className: 'vw-library' },
        h('div', { className: 'vw-lib-main' },
          h('header', { className: 'vw-lib-head' },
            h('div', { className: 'vw-head-main' },
              h('h1', null, t('tab.library')),
              h('p', { className: 'vw-sub' }, t(stats.renders === 1 ? 'libSubOneRender' : 'libSub', { sources: stats.sources, renders: stats.renders })))),
          h('div', { className: 'vw-lib-tools' },
            h('label', { className: 'vw-searchbox' }, h(Icon, { name: 'search', size: 15 }),
              h('input', { className: 'vw-search', type: 'search', placeholder: t('libSearch'), 'aria-label': t('libSearch'), value: query, onChange: event => setQuery(event.target.value) })),
            h('div', { className: 'vw-seg', role: 'group', 'aria-label': t('libKind') },
              ['all', 'sources', 'renders'].map(id => h('button', { key: id, type: 'button', 'aria-pressed': kind === id ? 'true' : 'false', onClick: () => setKind(id) },
                t(id === 'all' ? 'libAll' : id === 'sources' ? 'libSources' : 'libRenders')))),
            h('span', { className: 'vw-grow' }),
            clearable ? h('button', { type: 'button', className: 'vw-ghost vw-outline', onClick: onClear }, h(Icon, { name: 'trash', size: 13 }), t('clearRecords')) : null),
          error ? h('p', { className: 'vw-note vw-warn-line', role: 'status' }, t('libraryFailed')) : null,
          !items.length ? h('div', { className: 'vw-empty' },
            h('span', { className: 'vw-empty-frame', 'aria-hidden': 'true' }, h(Icon, { name: 'film', size: 22 })),
            h('h2', null, t('libEmpty')), h('p', null, t('libEmptyText')),
            h('button', { className: 'vw-primary', onClick: onBoard }, h(Icon, { name: 'grid', size: 14 }), t('toBoard')))
            : visible.length ? h('div', { className: 'vw-lib-groups' }, group('active', active), group('done', done))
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

    function FxCard({ t, type, fx, problems, onToggle, onValue, onSettle }) {
      const on = fx.picked.includes(type)
      const blocked = !on && ((type === 'clean' && fx.picked.includes('jump')) || (type === 'jump' && fx.picked.includes('clean')))
      const values = fx.values[type]
      return h('div', { className: 'vw-fx', 'data-effect': type, 'data-on': on ? 'true' : 'false', 'data-blocked': blocked ? 'true' : 'false' },
        h('button', {
          type: 'button', className: 'vw-fx-top', role: 'switch', 'aria-checked': on ? 'true' : 'false',
          'aria-disabled': blocked ? 'true' : undefined, onClick: () => { if (!blocked) onToggle(type) }
        },
        h('span', { className: 'vw-fx-ic' }, h(Icon, { name: FX_ICON[type], size: 13 })),
        h('span', { className: 'vw-fx-name' }, effectLabel(t, type), h('em', null, fxHint(t, type, values))),
        h('i', { className: 'vw-switch', 'aria-hidden': 'true' })),
        blocked ? h('p', { className: 'vw-fx-why' }, t(`effect.${type}.conflict`)) : null,
        on ? h('div', { className: 'vw-params' }, EFFECT_SPEC[type].map(field => {
          const id = `vw-fx-${type}-${field.key}`
          const issue = problems[`${type}.${field.key}`]
          const label = t(`param.${field.key}`)
          return h('div', { key: field.key, className: 'vw-param', 'data-param': field.key },
            h('label', { htmlFor: `${id}-n` }, label),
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
    function Timeline({ t, total, cuts, silences, analysis, jump, clean, time, trim, film, onSeek, onTrim, onScrub }) {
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
          trimmed ? h('span', { className: 'vw-tl-window' }, h('i', { className: 'vw-lg-window' }), `${timecode(from)} – ${timecode(to)}`) : null,
          jump ? h('span', null, h('i', { className: 'vw-lg-remove' }), t('jumpRemoved', { count: cuts.length })) : null,
          clean ? h('span', { 'data-analysis': analysis.status, role: analysis.status === 'error' ? 'alert' : undefined },
            h('i', { className: 'vw-lg-silence' }),
            analysis.status === 'loading' ? t('analyzing')
              : analysis.status === 'error' ? `${t('analyzeFailed')} · ${failureText(t, analysis.error, '')}`
                : t('silenceFound', { count: silences.length })) : null))
    }

    function Queue({ t, items, onAction, onClear }) {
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
          return h('li', { key: item.id, className: 'vw-q-row', 'data-render': item.id, 'data-status': item.status },
            h(Thumb, { item }),
            h('span', { className: 'vw-q-info' },
              h('b', { title: item.title || '' }, item.title || fileName(item.file) || item.id),
              h('span', null, [effects, when].filter(Boolean).join(' · '))),
            h('span', { className: 'vw-q-bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${item.status === 'done' ? 100 : percent(item.progress)}%` } })),
            h('span', { className: 'vw-q-status' }, status(item)),
            act ? h('button', { type: 'button', className: 'vw-q-act', onClick: () => onAction(item, act[2]), 'aria-label': act[1], title: act[1] }, h(Icon, { name: act[0], size: 12 })) : h('span', { className: 'vw-q-act' }))
        })) : h('p', { className: 'vw-q-empty' }, t('queueEmpty')))
    }

    function StudioView({ t, sources, renders, selectedId, onSelect, onSubmit, onAction, onClear, onBoard }) {
      const [fx, setFx] = useState(initialEffects)
      const [compare, setCompare] = useState('before')
      const [analysis, setAnalysis] = useState({ key: null, status: 'idle', silences: [], duration: null, error: null })
      const [time, setTime] = useState(0)
      const [mediaDuration, setMediaDuration] = useState(null)
      const [trim, setTrim] = useState({ in: 0, out: null })
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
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
      const output = source ? renders.find(item => item.downloadId === source.id && item.status === 'done' && item.mediaUrl && item.exists !== false) : null
      const queue = renders
      useEffect(() => { setTime(0); setMediaDuration(null); setTrim({ in: 0, out: null }); setCompare('before'); setError(null) }, [source?.id])

      const problems = effectProblems(fx)
      const invalid = Object.keys(problems).length > 0
      const chosen = EFFECT_ORDER.filter(type => fx.picked.includes(type))
      const total = mediaDuration || source?.duration || analysis.duration || 0
      const gap = Math.min(TRIM_GAP, Math.max(0.5, total / 4))
      const from = total > 0 ? Math.max(0, Math.min(trim.in, (trim.out ?? total) - gap)) : 0
      const to = total > 0 ? Math.min(total, Math.max(trim.out ?? total, from + gap)) : 0
      const trimmed = total > 0 && (from > 0.01 || to < total - 0.01)
      const span = Math.max(0, to - from)
      const window = trimmed ? { start: from, end: to } : null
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
            ...(window ? { trim: { start: Number(from.toFixed(3)), end: Number(to.toFixed(3)) } } : {})
          })
        } catch (failure) { setError(failure?.code || 'RENDER_FAILED') } finally { setBusy(false) }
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
          queue.length ? h(Queue, { t, items: queue, onAction, onClear }) : null)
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
                ' · ', chosen.length ? chosen.map(type => effectLabel(t, type)).join(' + ') : t('recut.none')))),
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
            jump: jumpOn, clean: cleanOn, time, trim: { in: from, out: to }, film, onSeek: seek,
            onTrim: next => setTrim({ in: next.in, out: next.out }), onScrub: playing => playing ? scrub() : resume()
          })),
        h('aside', { className: 'vw-studio-fx' },
          h('div', { className: 'vw-fx-head' }, h('b', null, t('recutEffects')), h('span', { className: 'vw-num' }, `${chosen.length}/${EFFECT_ORDER.length}`)),
          h('div', { role: 'group', 'aria-label': t('recutEffects') },
            EFFECT_ORDER.map(type => h(FxCard, { key: type, t, type, fx, problems, onToggle: toggle, onValue: update, onSettle: settle }))),
          h('div', { className: 'vw-fx-summary' },
            h('b', null, chosen.length ? t('recut.summary', { effects: chosen.map(type => effectLabel(t, type)).join(' · ') }) : t('recut.none'))),
          error ? h('p', { className: 'vw-error', role: 'alert' }, failureText(t, error, t('error.RENDER_FAILED'))) : null,
          h('button', { type: 'button', className: 'vw-primary vw-start', disabled: !chosen.length || invalid || busy, onClick: submit },
            h(Icon, { name: 'scissors', size: 14 }), t('recutStart')),
          firstProblem ? h('p', { className: 'vw-start-note vw-bad' }, `${t(`param.${firstProblem.field.key}`)} · ${paramProblemText(t, firstProblem.problem, firstProblem.field)}`) : null),
        h(Queue, { t, items: queue, onAction, onClear }))
    }
    function Panel({ ctx, t }) {
      const { view, load, busy, downloading, rendering } = useBoard()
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

      const watches = data?.state?.watches || []
      const activeWatch = watches.find(watch => watch.id === watchId) || null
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

      const modal = Boolean(editor || settings || accountsOpen)
      const keys = useRef({})
      keys.current = { modal, player, sheetPlay, sheet, selected: selected.size }
      useEffect(() => {
        const onKey = event => {
          const now = keys.current
          if (event.key === 'Escape') {
            if (now.modal) return
            if (now.player) { setPlayer(null); return }
            if (now.sheetPlay) { setSheetPlay(false); return }
            if (now.sheet) { setSheet(null); return }
            if (now.selected) setSelected(new Set())
            return
          }
          if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return
          const index = ['1', '2', '3'].indexOf(event.key)
          if (index < 0 || now.modal || now.player || now.sheet) return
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
        setTab('studio')
      }
      const goTab = id => {
        setPlayer(null)
        setSheet(null)
        setTab(id)
      }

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
      const renderItems = lib.items.filter(item => item.kind === 'render')
      const counts = {
        board: (data?.board || []).length,
        library: lib.stats.sources + lib.stats.renders,
        studio: renderItems.filter(isActive).length
      }
      const pulses = { board: busy, library: downloading, studio: rendering }

      const scanAction = tab !== 'board' ? null
        : busy ? h('button', { className: 'vw-primary', onClick: stop, 'data-dsh-no-drag': '' }, h(Icon, { name: 'pause', size: 13 }), h('span', null, t('stop')))
          : h('button', { className: 'vw-primary', onClick: () => run(activeWatch?.id, !activeWatch), disabled: !watches.length, 'data-dsh-no-drag': '' },
            h(Icon, { name: 'play', size: 13 }), h('span', null, activeWatch ? `${t('run')} · ${activeWatch.name}` : t('run')))

      const board = h('div', { className: 'vw-board' },
        h(WatchRail, {
          t, watches, watchId, total: (data?.board || []).length, accounts, platforms,
          settings: data?.state?.settings, tools: data?.tools,
          onPick: setWatchId, onEdit: setEditor, onAdd: () => setEditor({}), onAccounts: () => setAccountsOpen(true)
        }),
        h('main', { className: 'vw-main' },
          h('header', { className: 'vw-head' },
            h('div', { className: 'vw-head-main' },
              h('p', { className: 'vw-overline' }, overline.filter(Boolean).map((text, index) => h(React.Fragment, { key: index }, index ? h('i', { className: 'vw-sep' }) : null, h('span', null, text)))),
              h('h1', { title: scope }, scope),
              h('p', { className: 'vw-sub' }, subtitle)),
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
          onAccounts: () => setAccountsOpen(true), onSettings: () => setSettings(true), action: scanAction
        }),
        h('div', { ref: viewRef, className: 'vw-view', 'data-view': tab },
          tab === 'board' ? board
            : tab === 'library' ? h(LibraryView, {
              t, lib, error: libError, dir: lib.dir || data?.state?.settings?.downloadDir || null,
              onOpen: setPlayer, onAction: itemAction, onClear: clearDownloads, onStudio: goStudio, onBoard: () => goTab('board')
            })
              : h(StudioView, {
                t, sources, renders: renderItems, selectedId: studioId, onSelect: setStudioId,
                onSubmit: startRender, onAction: itemAction, onClear: clearRenders, onBoard: () => goTab('board')
              })),
        tab === 'board' && chosen.length ? h('footer', { className: 'vw-selbar', 'data-dsh-no-drag': '' },
          h('b', null, t('selected', { count: chosen.length })),
          h('i', { className: 'vw-sep-v', 'aria-hidden': 'true' }),
          h('button', { className: 'vw-ghost', onClick: () => summarize(chosen) }, h(Icon, { name: 'spark', size: 14 }), h('span', null, t('summarizeSelected'))),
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
.vw-scrim{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:20px;background:var(--dsw-alias-bg-mask-1);animation:vw-fade .18s both}
.vw-dialog{width:min(480px,100%);max-height:100%;display:flex;flex-direction:column;overflow:auto;border-radius:22px;background:var(--vw-card);box-shadow:var(--dsw-elevation-prominent);animation:vw-pop .35s var(--vw-ease) both;container-type:inline-size}
.vw-dialog.vw-tall{max-height:min(100%,calc(100vh - 40px));overflow:hidden}
.vw-wide{width:min(560px,100%)}
.vw-dialog>header{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 18px;border-bottom:1px solid var(--vw-line)}
.vw-dialog h2{flex:1;font-size:18px;line-height:1.4;font-weight:600;letter-spacing:-.01em}
.vw-form{display:flex;flex-direction:column;gap:12px;padding:16px 18px 18px}
.vw-form-tall{flex:1;min-height:0;gap:0;overflow:hidden;padding:0 18px 16px}
.vw-form-scroll{display:flex;flex-direction:column;gap:0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:4px 2px 14px;margin:0 -2px;scrollbar-width:thin}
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
.vw-fold-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0 12px 16px;align-items:start}
.vw-span{grid-column:1/-1}
.vw-pair{display:flex;align-items:center;gap:8px;min-width:0}
.vw-pair>.vw-unit{flex:1;min-width:0}
.vw-dash{flex:none;color:var(--vw-ink-4);font-size:12px}
.vw-inline{display:flex;align-items:center;gap:10px;min-width:0}
.vw-inline>input{flex:1;min-width:0}
.vw-seg{display:inline-flex;align-items:center;gap:2px;flex:none;max-width:100%;height:34px;padding:3px;border-radius:10px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 1px var(--vw-line)}
.vw-seg button{height:28px;min-width:30px;padding:0 8px;border-radius:7px;color:var(--vw-ink-3);font-size:12px;line-height:28px;white-space:nowrap;transition:background .15s,color .15s}
.vw-seg button:hover{color:var(--vw-ink)}
.vw-seg button[aria-pressed=true]{background:var(--vw-layer-3);color:var(--vw-ink);box-shadow:inset 0 0 0 .5px var(--vw-line-strong)}
@container (max-width:520px){.vw-fold-body{grid-template-columns:minmax(0,1fr)}.vw-span{grid-column:auto}}
.vw-unit{position:relative;display:flex;align-items:center}
.vw-unit>i{position:absolute;right:11px;color:var(--vw-ink-4);font-size:11.5px;font-style:normal;pointer-events:none}
.vw-unit>input{padding-right:36px}
.vw-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}
.vw-row:has(>.vw-narrow){grid-template-columns:minmax(0,1fr) 124px}
.vw-row>.vw-field{min-width:0}
.vw-field{display:grid;gap:6px;min-width:0}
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
.vw-seg{display:inline-flex;gap:2px;padding:3px;border-radius:11px;background:var(--vw-layer-1);box-shadow:inset 0 0 0 .5px var(--vw-line)}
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
.vw-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:15px;min-height:26px}
.vw-chips-label{margin-right:2px;font-size:10px;line-height:16px;color:var(--vw-ink-4);letter-spacing:.05em}
.vw-root .vw-chip{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--vw-line-strong);color:var(--vw-ink-3);font-size:11.5px;line-height:24px;transition:background .15s,color .15s,box-shadow .15s}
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
.vw-switchy span{display:none}
.vw-creator{grid-template-columns:minmax(0,1fr) auto auto;gap:10px}
.vw-creator-top,.vw-creator-best{display:none}
}
.vw-grow{flex:1 1 auto;min-width:0}
.vw-player-head>.vw-icon:last-child{margin-left:auto}
@media (prefers-reduced-motion:reduce){.vw-root *,.vw-root *::before,.vw-root *::after{animation:none!important;transition:none!important}}
body:not([data-ds-dark-theme]) .vw-ambient i{opacity:.55}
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

    return { apply, inject: ['desktopWorkbenches', 'locale', 'slots', 'uiWorkspace', 'layout'] }
  }
})
