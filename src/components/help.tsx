import type { ReactNode } from 'react'
import { CircleHelpIcon } from 'lucide-react'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/**
 * 欄の横に置く「?」。押すと説明を出し、外を押すと閉じる
 * (スマホにはマウスを乗せる操作が無いので、乗せて出すのではなく押して開く)
 */
export function Help({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger
        // 押せる範囲は広めにとり、見出しの行の高さは変えない (上下にはみ出させる)
        className="-my-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
        aria-label={`${label}の説明`}
      >
        <CircleHelpIcon className="size-[1.125rem]" />
      </PopoverTrigger>
      <PopoverContent className="w-64">{children}</PopoverContent>
    </Popover>
  )
}
