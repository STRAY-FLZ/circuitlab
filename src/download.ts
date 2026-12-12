export function download(text: string, name: string, type = 'application/json;charset=utf-8') {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([text], { type }))
  try {
    link.href = url
    link.download = name
    link.click()
  } finally {
    // Allow the browser to start reading before releasing the blob.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
