"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { toast } from "sonner";
import { HumanCheck } from "@/components/human-check";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "./ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { sendContactMessage } from "@/lib/account-actions";
import { contactSchema, contactTopics, type ContactInput } from "@/lib/schemas/auth";

export function ContactForm({ name = "", email = "" }: { name?: string; email?: string }) {
    const [sent, setSent] = useState(false);
    const [captcha, setCaptcha] = useState("");
    const form = useForm<ContactInput>({
        resolver: zodResolver(contactSchema),
        defaultValues: { name, email, topic: "General", message: "", website: "" },
    });
    const { isSubmitting } = useFormState({ control: form.control });

    async function onSubmit(values: ContactInput) {
        try {
            const result = await sendContactMessage({ ...values, captcha });
            if (!result.ok) {
                toast.error(result.error);
                return;
            }
            setSent(true);
            form.reset({ name: values.name, email: values.email, topic: "General", message: "", website: "" });
        } catch {
            toast.error("Could not send your message. Please try again.");
        }
    }
    if (sent) {
        return (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
                <CheckCircle2 className="size-10 text-primary" />
                <h2 className="text-lg font-semibold">Message sent</h2>
                <p>Thanks for writing. An editor reads every message and replies to the email you gave, usually within two working
                    days.</p>

                <Button variant="outline" className="mt-2 rounded-full" onClick={() => setSent(false)}>
                    Send another
                </Button>
            </div>
        );
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Name</FormLabel>
                                <FormControl>
                                    <Input {...field} autoComplete="name" placeholder="Your name" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Email</FormLabel>
                                <FormControl>
                                    <Input {...field} type="email" autoComplete="email" placeholder="you@example.com" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
                <FormField
                    control={form.control}
                    name="topic"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Topic</FormLabel>
                            <Select
                                selectedKey={field.value}
                                onSelectionChange={(key) => {
                                    if (typeof key === "string") field.onChange(key);
                                }}
                            >
                                <FormControl>
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {contactTopics.map((topic) => (
                                        <SelectItem key={topic} id={topic}>
                                            {topic}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                                <Textarea {...field} placeholder="What would you like to tell the desk?" className="min-h-33" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="website"
                    render={({ field }) => (
                        <FormItem className="hidden">
                            <FormLabel className="sr-only">Leave this empty</FormLabel>
                            <FormControl>
                                <Input {...field} tabIndex={-1} autoComplete="off" aria-hidden="true" />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <HumanCheck onToken={setCaptcha} />
                <Button type="submit" className="rounded-full" isDisabled={isSubmitting}>
                    {isSubmitting ? "Sending" : "Send message"}
                </Button>
            </form>
        </Form>
    );
}