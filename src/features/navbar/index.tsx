import { MoonIcon, SunIcon } from "lucide-react";
import { Toggle } from "../../shared/ui/toggle";
import { Button } from "../../shared/ui/button";
import { useTheme } from "../../shared/providers/ThemeProvider";

const Navbar = () => {
    const { theme, toggleTheme } = useTheme();
    return (
        <header className="w-full flex items-center justify-between px-4 py-2 border-b border-border">
            <div className="flex items-center gap-2 font-bold text-lg">
            <img
                src="src/assets/duckql-logo.png" alt="DuckQL Logo" width={32} height={32} />
                DuckQL
                </div>
            <Toggle onClick={toggleTheme}>
                <Button variant="secondary">
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </Button>
            </Toggle>
        </header>
    )
}


export default Navbar;