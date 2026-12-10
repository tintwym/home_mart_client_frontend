import { useSharedProps } from '@/lib/bootstrap';
import type { SharedData } from '@/types';
import AppLogoIcon from './app-logo-icon';

export default function AppLogo() {
    const { name } = useSharedProps();

    return (
        <>
            <div className="flex aspect-square size-10 items-center justify-center overflow-hidden sm:size-11">
                <AppLogoIcon className="size-full object-contain" />
            </div>
            <div className="ml-1 grid hidden flex-1 text-left text-sm sm:grid">
                <span className="mb-0.5 truncate leading-tight font-semibold">
                    {name}
                </span>
            </div>
        </>
    );
}
