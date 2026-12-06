import { EmptyState } from '@/ui/components/empty-state'

export default function BoardPage() {
  return (
    <EmptyState
      description="Messages received by your WhatsApp number will show up here as contacts."
      title="No contacts yet"
    />
  )
}
