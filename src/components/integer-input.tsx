import { useState, type ComponentProps, type ReactNode } from 'react'

import { Help } from '@/components/help'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { parseInteger } from '@/lib/timing'

/**
 * 整数の入力欄。打ちかけで読めない値 (範囲の外も) のあいだは、前の値のままにする。
 * ほかのタブの同じ欄で値が変わったら、表示をその値に合わせる。
 * empty を渡すと、欄を作ったときと外で値が変わったときに、値が empty なら欄を空にして薄く empty を見せる
 * (消さずにそのまま打ち始められるように)。自分で打った値は、empty と同じでもそのまま出す。空にした欄は empty とみなす
 */
export function IntegerInput({
  value,
  onChange,
  min,
  max,
  empty,
  ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'min' | 'max' | 'placeholder'> & {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  empty?: number
}) {
  const textOf = (v: number) => (v === empty ? '' : String(v))
  const [text, setText] = useState(textOf(value))
  /** 欄に出している値 (これと違う値が来たら、外で変わったので表示を合わせる) */
  const [shown, setShown] = useState(value)
  if (value !== shown) {
    setShown(value)
    setText(textOf(value))
  }
  return (
    <Input
      inputMode="numeric"
      {...props}
      placeholder={empty === undefined ? undefined : String(empty)}
      value={text}
      onChange={(e) => {
        setText(e.target.value)
        const v = empty !== undefined && e.target.value.trim() === '' ? empty : parseInteger(e.target.value)
        if (v !== null && (min === undefined || v >= min) && (max === undefined || v <= max)) {
          setShown(v)
          onChange(v)
        }
      }}
    />
  )
}

/** 見出しを上に置いた整数の欄。help があれば、見出しの横の「?」で説明を出す */
export function IntegerField({
  id,
  label,
  help,
  ...props
}: { id: string; label: string; help?: ReactNode } & Omit<ComponentProps<typeof IntegerInput>, 'id'>) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1">
        <Label htmlFor={id} className="text-sm font-normal text-muted-foreground">
          {label}
        </Label>
        {help && <Help label={label}>{help}</Help>}
      </div>
      <IntegerInput id={id} className="font-mono" {...props} />
    </div>
  )
}
