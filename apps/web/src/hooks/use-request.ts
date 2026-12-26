import { useEffect, useState } from "react"
import { errorMessage } from "@/lib/format"

export function useRequest<T>(
  loader: (signal: AbortSignal) => Promise<T>,
  key: string
) {
  const [result, setResult] = useState<{
    key: string
    data?: T
    error?: string
  }>({ key: "" })
  useEffect(() => {
    const controller = new AbortController()
    loader(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ key, error: errorMessage(error) })
      })
    return () => controller.abort()
    // The caller supplies a stable key containing every input to the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return result.key === key
    ? { ...result, loading: false }
    : { data: undefined, error: undefined, loading: true }
}
