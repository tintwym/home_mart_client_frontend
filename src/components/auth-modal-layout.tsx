'use client';

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useCloseAuthModal } from '@/hooks/use-close-auth-modal';

/** Full-viewport glass overlay — dims navbar, content, and footer together. */
export function AuthModalLayout({ children }: { children: React.ReactNode }) {
    const close = useCloseAuthModal();
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                close();
            }
        };
        window.addEventListener('keydown', onKeyDown);

        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [close]);

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
        >
            <motion.button
                type="button"
                className="absolute inset-0 cursor-default bg-background/55 backdrop-blur-md"
                aria-label="Close dialog"
                onClick={close}
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.div
                className="relative z-10 w-full max-w-md"
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
                initial={
                    reduceMotion ? false : { opacity: 0, y: 14, scale: 0.97 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                    type: 'spring',
                    stiffness: 280,
                    damping: 26,
                    mass: 0.85,
                }}
            >
                {children}
            </motion.div>
        </div>
    );
}
