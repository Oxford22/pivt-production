import { Checkbox } from "@/components/ui/checkbox";

interface TableCheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  onClick?: (e: React.MouseEvent) => void;
}

export function TableCheckbox({ checked, onCheckedChange, onClick }: TableCheckboxProps) {
  return (
    <div onClick={onClick} className="flex items-center justify-center">
      <Checkbox
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label="Select row"
        className="h-4 w-4"
      />
    </div>
  );
}
