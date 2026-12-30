/** Is the site open as an installed app, without the browser around it? */
export function isStandalone(): boolean {
  return matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

export const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)

/** Gives the user a file. An installed app on an iPhone has no downloads, so there it opens the share sheet. */
export async function saveFile(name: string, blob: Blob): Promise<void> {
  if (isIOS && isStandalone()) {
    const file = new File([blob], name, { type: blob.type })
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch((err: unknown) => {
        // Closing the sheet is not a failure.
        if (!(err instanceof DOMException && err.name === 'AbortError')) throw err
      })
      return
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
