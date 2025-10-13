import React from 'react';
import { COMPANY } from '@/lib/company';
import Image from 'next/image';

export const ZapFlowLogo = ({ className }: { className?: string }) => {
    if (COMPANY.logoUrl) {
        return (
            <div className={`relative h-10 w-32 ${className}`}>
                <Image 
                    src={COMPANY.logoUrl} 
                    alt={`${COMPANY.name} Logo`}
                    fill
                    style={{ objectFit: 'contain' }}
                    priority
                />
            </div>
        )
    }
    return (
        <div className={`text-2xl font-bold tracking-tight ${className}`} style={{ color: COMPANY.primary }}>
            {COMPANY.name}
        </div>
    );
};

export const BrazilFlagIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="14" viewBox="0 0 20 14">
        <rect width="20" height="14" fill="#009B3A"/>
        <path d="M10 2L18 7L10 12L2 7L10 2Z" fill="#FFCC29"/>
        <circle cx="10" cy="7" r="3" fill="#002776"/>
    </svg>
);
