import NativeSelect from "@modules/common/components/native-select"
import { SelectHTMLAttributes, useMemo } from "react"

export type DistrictOption = {
  id: string
  name: string
}

type DistrictSelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "name"> & {
  label?: string
  name: string
  districts: DistrictOption[]
  value?: string
  defaultValue?: string
}

const DistrictSelect = ({
  label = "District",
  name,
  districts,
  value,
  defaultValue,
  required,
  ...props
}: DistrictSelectProps) => {
  const currentValue =
    value != null ? String(value) : defaultValue != null ? String(defaultValue) : ""
  const options = useMemo(
    () => districts.map((district) => district.name),
    [districts]
  )
  const hasSavedValue = !!currentValue && !options.includes(currentValue)

  return (
    <div className="flex flex-col gap-y-1">
      <label
        htmlFor={name}
        className="txt-compact-medium-plus text-ui-fg-base"
      >
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </label>
      <NativeSelect
        id={name}
        name={name}
        placeholder="Select district"
        required={required}
        value={value !== undefined ? String(value) : undefined}
        defaultValue={value === undefined ? defaultValue : undefined}
        {...props}
      >
        {hasSavedValue && (
          <option value={currentValue}>{currentValue}</option>
        )}
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}

export default DistrictSelect
