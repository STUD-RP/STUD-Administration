import type { Timezone } from "@repo/models/I18n"
import { getTimeZone } from "@repo/utils/date"
import { useEffect, useRef } from "react"
import { useTimezoneMutation } from "./i18n.functions.ts"

interface TimezoneAutoDetectProps {
  currentTimezone: Timezone
  isTimezoneAutoDetected: boolean
  isTimezoneSaved: boolean
}

export const TimezoneAutoDetect: React.FC<TimezoneAutoDetectProps> = (props) => {
  const { currentTimezone, isTimezoneAutoDetected, isTimezoneSaved } = props
  const timezoneMutation = useTimezoneMutation()
  const hasSynced = useRef(false)
  const syncInputOnMount = useRef({
    currentTimezone,
    isTimezoneAutoDetected,
    isTimezoneSaved,
    timezoneMutation,
  })

  useEffect(() => {
    if (hasSynced.current) {
      return
    }
    hasSynced.current = true

    const sync = async (): Promise<void> => {
      const syncInput = syncInputOnMount.current
      if (!syncInput.isTimezoneAutoDetected) {
        return
      }
      const browserTimezone = getTimeZone()
      const hasDisplayTimezone = browserTimezone === syncInput.currentTimezone
      if (hasDisplayTimezone && syncInput.isTimezoneSaved) {
        return
      }
      await syncInput.timezoneMutation.mutateAsync({
        timezone: browserTimezone,
        timezoneAutoDetected: true,
      })
    }

    sync().catch((error: unknown) => {
      console.error(error)
    })
  }, [])

  return <></>
}
