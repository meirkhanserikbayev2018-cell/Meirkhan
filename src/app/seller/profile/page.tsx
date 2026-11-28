import { updateSellerProfile } from "@/actions/seller";
import { Card, CardContent } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

export const metadata = { title: "Профиль компании" };

export default async function SellerProfilePage() {
  const { seller } = await requireSeller();
  return (
    <Card className="max-w-2xl">
      <CardContent className="pt-4 sm:pt-5">
        <ProfileForm seller={seller} action={updateSellerProfile} />
      </CardContent>
    </Card>
  );
}
