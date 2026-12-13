import { spawn } from 'node:child_process'
import { copyFile as fsCopyFile, mkdir as fsMkdir, writeFile as fsWriteFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { defaultDownloadDir } from './downloads.js'

const INVALID_PATH_CHARS = /[\\/:*?"<>|]/g

export function safeTitle(value) {
  const title = String(value || '')
    .replace(/[\0-\x1f\x7f]/g, '')
    .replace(INVALID_PATH_CHARS, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '')
    .slice(0, 80)
  return title || '未命名片子'
}

function packageData(project) {
  const publish = project?.publish || {}
  const sources = Array.isArray(publish.sources) ? publish.sources : []
  const description = typeof publish.description === 'string' ? publish.description.trim() : ''
  const attribution = sources.length
    ? `\n\n素材来源：\n${sources.map(source => {
      const title = String(source?.title || '').trim()
      const author = String(source?.author || '').trim()
      const url = String(source?.url || '').trim()
      const label = [title, author].filter(Boolean).join(' · ') || url
      return `- ${label}${url && label !== url ? `：${url}` : ''}`
    }).join('\n')}`
    : ''
  return {
    ytTitle: typeof publish.ytTitle === 'string' ? publish.ytTitle.trim() : '',
    tkTitle: typeof publish.tkTitle === 'string' ? publish.tkTitle.trim() : '',
    description,
    youtubeDescription: `${description}${attribution}`,
    tagsYt: Array.isArray(publish.tagsYt) ? publish.tagsYt.filter(Boolean).map(tag => String(tag).replace(/^#+/, '').trim()).filter(Boolean) : [],
    tagsTk: Array.isArray(publish.tagsTk) ? publish.tagsTk.filter(Boolean).map(tag => String(tag).replace(/^#+/, '').trim()).filter(Boolean) : []
  }
}

function outputFields({ project, durationSec, hasCover = false }) {
  const data = packageData(project)
  const youtubeTitle = data.ytTitle || data.tkTitle
  const directory = project?._maitianDir
    ? basename(String(project._maitianDir))
    : `${safeTitle(project?.title)}-${String(project?.id || '').slice(0, 8)}`
  const value = {
    version: 1,
    id: directory,
    name: String(project?.title || ''),
    video: '成片.mp4'
  }
  if (Number.isFinite(durationSec) && durationSec > 0) value.durationSec = durationSec
  if (hasCover) value.covers = { '16x9': '封面/cover-16x9.jpg' }
  value.platforms = {
    youtube: {
      ...(hasCover ? { covers: ['16x9'] } : {}),
      title: youtubeTitle,
      desc: data.youtubeDescription,
      tags: data.tagsYt
    }
  }
  value.manualTiktok = { title: data.tkTitle, body: data.description, tags: data.tagsTk }
  return value
}

export function maitianMarkdown({ project, videoPath }) {
  const data = packageData(project)
  const youtubeTitle = data.ytTitle || data.tkTitle
  return [
    `# ${String(project?.title || '')}`,
    '',
    `> 成片视频：${videoPath}`,
    '',
    '## 三、YouTube',
    '**标题：**',
    youtubeTitle,
    '**简介：**',
    data.youtubeDescription,
    '**标签：**',
    data.tagsYt.join(', '),
    '',
    '## TikTok（手工发布）',
    '**标题：**',
    data.tkTitle,
    '**正文：**',
    data.description,
    '**标签：**',
    data.tagsTk.map(tag => `#${tag}`).join(' '),
    ''
  ].join('\n')
}

export function maitianJson({ project, durationSec, hasCover = false, dir = '' }) {
  const withDirectory = { ...project, ...(dir ? { _maitianDir: dir } : {}) }
  return outputFields({ project: withDirectory, durationSec, hasCover })
}

function durationFromProbe(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    try { return durationFromProbe(JSON.parse(value)) } catch { return Number.isFinite(Number(value)) ? Number(value) : null }
  }
  if (!value || typeof value !== 'object') return null
  if (Number.isFinite(Number(value.duration))) return Number(value.duration)
  if (value.format) return durationFromProbe(value.format)
  return null
}

async function probeDuration(file, ffprobe) {
  if (typeof ffprobe === 'function') {
    try { return durationFromProbe(await ffprobe(file)) } catch { return null }
  }
  if (typeof ffprobe !== 'string' || !ffprobe) return null
  return await new Promise(resolve => {
    let output = ''
    let child
    try {
      child = spawn(ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', file], {
        stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true
      })
    } catch { resolve(null); return }
    child.stdout?.on('data', chunk => { output = (output + chunk.toString('utf8')).slice(0, 200_000) })
    child.on('error', () => resolve(null))
    child.on('close', code => resolve(code === 0 ? durationFromProbe(output) : null))
  })
}

export async function buildMaitianProject({
  project,
  render,
  state,
  dir,
  copyFile = fsCopyFile,
  mkdir = fsMkdir,
  writeFile = fsWriteFile,
  ffprobe
}) {
  const downloadDir = dir || state?.settings?.downloadDir || defaultDownloadDir(homedir())
  const folder = `${safeTitle(project?.title)}-${String(project?.id || '').slice(0, 8)}`
  const outputDir = resolve(downloadDir, '发布', folder)
  const videoSource = render?.file || render?.output
  if (!videoSource) throw new Error('The render file is unavailable.')
  const videoPath = join(outputDir, '成片.mp4')
  await mkdir(outputDir, { recursive: true })
  await copyFile(videoSource, videoPath)

  const warnings = []
  const coverSource = project?.publish?.coverFile
  let hasCover = false
  if (coverSource) {
    const coverPath = join(outputDir, '封面', 'cover-16x9.jpg')
    try {
      await mkdir(join(outputDir, '封面'), { recursive: true })
      await copyFile(coverSource, coverPath)
      hasCover = true
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'NOT_FOUND'].includes(error?.code)) throw error
      warnings.push('封面文件不见了，去发布包里重新点一帧。')
    }
  } else {
    warnings.push('还没有选封面，YouTube 会没有缩略图。去发布包里点一帧。')
  }

  const durationSec = Number.isFinite(Number(render?.duration)) && Number(render.duration) > 0
    ? Number(render.duration)
    : await probeDuration(videoSource, ffprobe)
  if (!project?.publish?.ytTitle && project?.publish?.tkTitle) warnings.push('没写 YouTube 标题，先用 TikTok 的标题顶上。')
  if (durationSec > 180 && Array.isArray(project?.targets) && project.targets.includes('youtube')) {
    warnings.push(`成片 ${Math.round(durationSec)}s，超过 YouTube Shorts 的 180s，会按普通长片发布。`)
  }

  const markdown = maitianMarkdown({ project, videoPath })
  const json = maitianJson({ project, durationSec, hasCover, dir: outputDir })
  await writeFile(join(outputDir, '发布素材.md'), markdown, 'utf8')
  await writeFile(join(outputDir, 'publish.json'), `${JSON.stringify(json, null, 2)}\n`, 'utf8')
  const files = ['成片.mp4', '发布素材.md', 'publish.json']
  if (hasCover) files.push('封面/cover-16x9.jpg')
  return { dir: outputDir, files, warnings }
}
