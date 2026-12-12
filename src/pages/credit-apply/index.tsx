import React from 'react'
import dynamic from 'next/dynamic'
import MetaData from '@/components/metadata-component/MetaData'
const CreditApplyPage = dynamic(() => import('@/components/pagecomponents/CreditApplyPage'), { ssr: false })

const index = () => {
    return (
        <div>
            <MetaData pageName="/credit-apply" title={`${process.env.NEXT_PUBLIC_META_TITLE}`} />
            <CreditApplyPage />
        </div>
    )
}

export default index
