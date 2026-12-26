import { Page } from "@/components/layout/page"
import { useAuth } from "@/components/auth-provider"
import { Message } from "@/components/shared/feedback"
import { PhysicalReadout } from "@/components/features/profile/physical-readout"

export default function ProfilePage() {
  const member = useAuth().info?.member
  return (
    <Page
      title="Mi perfil"
      description={
        member ? `${member.nombre} ${member.apellido1}` : "Seguimiento físico"
      }
    >
      {member ? (
        <PhysicalReadout memberId={member.id} />
      ) : (
        <Message>
          Tu cuenta debe estar vinculada a un miembro del gimnasio.
        </Message>
      )}
    </Page>
  )
}
