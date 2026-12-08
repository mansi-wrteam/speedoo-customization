import React from 'react'
import dynamic from 'next/dynamic'
import MetaData from '@/components/metadata-component/MetaData'
const CreditOrderPage = dynamic(() => import('@/components/pagecomponents/CreditOrderPage'), { ssr: false })

const index = () => {
    return (
        <div>
            <MetaData pageName="/credit-order/" title={`${process.env.NEXT_PUBLIC_META_TITLE}`} />
            <CreditOrderPage />
        </div>
    )
}

export default index
