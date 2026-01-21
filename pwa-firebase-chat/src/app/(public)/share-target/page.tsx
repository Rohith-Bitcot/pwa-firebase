"use client"
import React from 'react'
import dynamic from 'next/dynamic'
const ShareTarget = dynamic(() => import('@/components/share-target'), { ssr: false })

const ShareTargetPage = () => <ShareTarget />

export default ShareTargetPage;