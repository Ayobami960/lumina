"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, useFormState } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "./ui/textarea";
import { updateProfile, updateSettings } from "@/lib/actions";
import { profileSchema, type ProfileInput } from "@/lib/schemas/auth";
import { settingsSchema, type SettingsInput } from "@/lib/schemas/article";


export function ProfileForm({
    email,
    name,
    bio,
    dateOfBirth,
    location,
    website,
    phone,
}: {
    email: string;
    name: string;
    bio: string;
    dateOfBirth: string;
    location: string;
    website: string;
    phone: string;
}) {
    const router = useRouter();
    const form = useForm<ProfileInput>({
        resolver: zodResolver(profileSchema),
        defaultValues: { name, bio, dateOfBirth, location, website, phone },
    });
    const { isSubmitting } = useFormState({ control: form.control });

    async function onSubmit(values: ProfileInput) {
        const result = await updateProfile(values);
        if (!result.ok) {
            toast.error(result.error);
            return;
        }
        toast.success("Profile saved");
        router.refresh();
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}
                className="grid gap-4 sm:grid-cols-2"
            >
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                                <Input {...field} autoComplete="name" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="grid gap-2">
                    <Label htmlFor="profile-email">Email</Label>
                    <Input id="profile-email" value={email} readOnly disabled autoComplete="email" />
                    <p className="text-xs text-muted-foreground">Email stays on the account and cannot be changed here.</p>
                </div>
                <FormField
                    control={form.control}
                    name="dateOfBirth"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Date of birth</FormLabel>
                            <FormControl>
                                <Input {...field} type="date" autoComplete="bday" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />


                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Phone</FormLabel>
                            <FormControl>
                                <Input {...field} type="tel" autoComplete="tel" placeholder="Optional" />
                            </FormControl>
                            <FormMessage />

                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Location</FormLabel>
                            <FormControl>
                                <Input {...field} autoComplete="address-level" placeholder="City" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Website</FormLabel>
                            <FormControl>
                                <Input {...field} type="url" inputMode="url" placeholder="https://" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Bio</FormLabel>
                            <FormControl>
                                <Textarea {...field} rows={4} placeholder="A line or the about you" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <div className="sm:col-span-2">
                    <Button type="submit" isDisabled={isSubmitting}>
                        Save profile
                    </Button>
                </div>
            </form>
        </Form>
    )
}

export function SettingsForm({
  values,
}: {
  values: SettingsInput;
}) {
  const router = useRouter();

  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: values,
  });

  const { isSubmitting } = useFormState({
    control: form.control,
  });

  async function onSubmit(input: SettingsInput) {
    try {
      const result = await updateSettings(input);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Site settings saved");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  }

  const fields = [
    { name: "siteName", label: "Site name" },
    { name: "tagline", label: "Tagline" },
    { name: "description", label: "Description" },
  ] as const;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        {fields.map(({ name, label }) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>

                <FormControl>
                  {name === "description" ? (
                    <Textarea {...field} rows={4} />
                  ) : (
                    <Input {...field} />
                  )}
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />
        ))}

        <Button type="submit" isDisabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save settings"}
        </Button>
      </form>
    </Form>
  );
}