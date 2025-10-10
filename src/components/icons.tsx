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
