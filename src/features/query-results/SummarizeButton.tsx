import { BarChart3 } from "lucide-react";
import { Button } from "../../shared/ui/button";


interface SummarizeButtonProps {
    onClick?: () => void
}

const SummarizeButton = ({ onClick }: SummarizeButtonProps) => {
  return (
    <Button onClick={onClick}>
        <BarChart3 />
    </Button>
  );
}

export default SummarizeButton;