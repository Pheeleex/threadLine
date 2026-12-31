import { Camera, Mail, MessageCircle } from 'lucide-react'
import type { Channel } from '../types'

const channelNames: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  email: 'Email',
}

export function ChannelMark({ channel }: { channel: Channel }) {
  const Icon = channel === 'whatsapp' ? MessageCircle : channel === 'instagram' ? Camera : Mail
  return (
    <span className={`channel-mark channel-mark--${channel}`} aria-label={channelNames[channel]} title={channelNames[channel]}>
      <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}
