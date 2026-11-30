import { type ReactNode } from "react"
import { BRAND, BRAND_TOKENS, color } from "../brand"

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** A number with a slider when min / max are given. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <Field label={label}>
      <div className="number">
        {min !== undefined && max !== undefined ? (
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        ) : null}
        <input
          type="number"
          step={step}
          value={Math.round(value * 1000) / 1000}
          onChange={(e) => e.target.value !== "" && onChange(Number(e.target.value))}
        />
      </div>
    </Field>
  )
}

export function TextField({
  label,
  value,
  onChange,
  rows = 2,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  rows?: number
}) {
  return (
    <Field label={label}>
      <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )
}

export function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

/** A brand token (the app's colours) or a custom hex. */
export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const custom = !(value in BRAND)
  return (
    <Field label={label}>
      <div className="color">
        <span className="swatch" style={{ background: color(value) }} />
        <select value={custom ? "custom" : value} onChange={(e) => onChange(e.target.value === "custom" ? color(value) : e.target.value)}>
          {BRAND_TOKENS.map((t) => (
            <option key={t} value={t}>
              {t} · {BRAND[t]}
            </option>
          ))}
          <option value="custom">custom</option>
        </select>
        {custom ? <input type="color" value={value} onChange={(e) => onChange(e.target.value)} /> : null}
      </div>
    </Field>
  )
}
