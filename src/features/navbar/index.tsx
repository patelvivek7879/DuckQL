import logo from "../../assets/duckql-logo.png";
import { MoonIcon, SunIcon } from "lucide-react";
import { Toggle } from "../../shared/ui/toggle";
import { useTheme } from "../../providers/ThemeProvider";

const Navbar = () => {
    const { theme, toggleTheme } = useTheme();
    return (
        <header className="w-full flex items-center justify-between px-4 py-2 border-b border-border">
            <div className="flex items-center gap-2 font-bold text-lg">
            <img
                src={logo} alt="DuckQL Logo" width={32} height={32} />
                DuckQL
                </div>
            <Toggle onClick={toggleTheme} aria-label="Toggle color theme">
                <span>
                    {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                </span>
            </Toggle>
        </header>
    )
}

export default Navbar;