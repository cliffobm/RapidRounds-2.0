/** Bound streamed bytes and total read time before processing credentials. */
export async function boundedTesterJsonBody(
  request: Request
): Promise<unknown> {
  const length = request.headers.get('content-length')
  if (length && (!/^\d+$/.test(length) || Number(length) > 4096))
    throw Error('Invalid body')
  if (!request.body) throw Error('Missing body')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let timer: ReturnType<typeof setTimeout> | undefined
  const read = async () => {
    let bytes = 0,
      text = ''
    while (true) {
      const result = await reader.read()
      if (result.done) break
      bytes += result.value.byteLength
      if (bytes > 4096) throw Error('Invalid body')
      text += decoder.decode(result.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode()) as unknown
  }
  try {
    return await Promise.race([
      read(),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          void reader.cancel().catch(() => {})
          reject(Error('Read deadline'))
        }, 3000)
      }),
    ])
  } catch (error) {
    void reader.cancel().catch(() => {})
    throw error
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    reader.releaseLock()
  }
}
