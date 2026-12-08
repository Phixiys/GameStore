import { useState } from 'react'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ISO_DATE, parseIsoDate } from '@/lib/dates'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  id?: string
  /** `YYYY-MM-DD`, or empty string when unset */
  value: string
  onChange: (value: string) => void
  invalid?: boolean
}

export function DatePicker({ id, value, onChange, invalid }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = parseIsoDate(value)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          aria-invalid={invalid || undefined}
          className={cn('w-full justify-start font-normal', !selected && 'text-muted-foreground')}
        >
          <CalendarIcon />
          {selected ? format(selected, 'PPP') : 'Pick a release date'}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          startMonth={new Date(1970, 0)}
          endMonth={new Date(new Date().getFullYear() + 5, 11)}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            onChange(date ? format(date, ISO_DATE) : '')
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
