import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function ManualLogin() {
  return (
    <form
      action="/login"
      method="post"
      className="flex flex-col gap-4 border-t pt-4"
    >
      <p className="text-muted-foreground">Atau login manual tanpa session token.</p>
      <Input
        name="merchant_id"
        label="Merchant ID"
        autoComplete="username"
        required
      />
      <Input
        name="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        required
      />
      <Button
        type="submit"
        className="self-start"
      >
        Login
      </Button>
    </form>
  );
}
