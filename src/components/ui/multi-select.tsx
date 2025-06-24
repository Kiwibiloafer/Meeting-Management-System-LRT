import React from "react";
import ReactSelect, { MultiValue, Options } from "react-select";

export interface OptionType {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: OptionType[];
  value: OptionType[];
  onChange: (value: OptionType[]) => void;
  placeholder?: string;
  isDisabled?: boolean;
}

const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = "Select options...",
  isDisabled = false,
}) => {
  return (
    <ReactSelect
      isMulti
      options={options}
      value={value}
      onChange={val => onChange(val as OptionType[])}
      placeholder={placeholder}
      isDisabled={isDisabled}
      closeMenuOnSelect={false}
      classNamePrefix="react-select"
      styles={{
        control: (base) => ({ ...base, minHeight: 44 }),
        menu: (base) => ({ ...base, zIndex: 100 }),
      }}
    />
  );
};

export default MultiSelect; 