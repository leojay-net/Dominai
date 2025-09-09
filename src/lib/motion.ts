import React, { useEffect, useState } from 'react';
import { motion, MotionProps } from 'framer-motion';

// Dramatic card entrance / exit variants
export const cardVariants = {
    initial: { opacity: 0, y: 40, scale: 0.9, rotateX: 15, filter: 'blur(8px)' },
    animate: {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        filter: 'blur(0px)',
        transition: {
            duration: 0.8,
            ease: [0.23, 1, 0.32, 1],
            stiffness: 100,
            damping: 15
        }
    },
    exit: {
        opacity: 0,
        y: -20,
        scale: 0.9,
        rotateX: -10,
        filter: 'blur(4px)',
        transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] }
    }
};

// Container for staggered list animations
export const listContainer = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: 0.12,
            delayChildren: 0.05,
            duration: 0.3
        }
    }
};

// Individual list item animation
export const listItem = {
    hidden: {
        opacity: 0,
        y: 30,
        scale: 0.95,
        rotateX: 10,
        filter: 'blur(4px)'
    },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        rotateX: 0,
        filter: 'blur(0px)',
        transition: {
            type: 'spring',
            stiffness: 120,
            damping: 15,
            duration: 0.6
        }
    }
};

export const fadeInUp = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

export function usePrefersReducedMotion() {
    const [reduced, set] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => set(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, []);
    return reduced;
}

// Shared hover/tap springy interaction
export const springHover = {
    whileHover: {
        y: -8,
        scale: 1.03,
        rotateY: 3,
        boxShadow: '0 20px 40px rgba(0,0,0,0.12)',
        transition: {
            type: 'spring',
            stiffness: 300,
            damping: 20
        }
    },
    whileTap: {
        scale: 0.98,
        y: 2,
        transition: { duration: 0.1 }
    }
};

export const subtlePulse = {
    animate: {
        boxShadow: [
            '0 0 0 0 rgba(59,130,246,0.0)',
            '0 0 0 6px rgba(59,130,246,0.08)',
            '0 0 0 0 rgba(59,130,246,0.0)'
        ],
        transition: { duration: 3.5, repeat: Infinity }
    }
};

// Wrapper that respects reduced motion preference
export function MotionDiv(props: MotionProps & { className?: string; children?: React.ReactNode }) {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
        // Create shallow copy omitting known animation keys without binding them (avoids unused warnings)
        const clone: Record<string, unknown> = {};
        for (const key in props) {
            if (!['initial', 'animate', 'exit', 'transition', 'whileHover', 'whileTap'].includes(key)) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                clone[key] = (props as unknown as Record<string, any>)[key];
            }
        }
        return React.createElement('div', clone, props.children as React.ReactNode);
    }
    return React.createElement(motion.div, props as unknown as React.PropsWithChildren<MotionProps>);
}
