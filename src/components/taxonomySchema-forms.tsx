"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm, useFormState } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createCategory, createTag } from "@/lib/actions";
import { taxonomySchema } from "@/lib/schemas/article";
import { z } from "zod";

const categoryFormSchema = taxonomySchema;
const tagFormSchema = taxonomySchema.pick({ name: true});

export function CategoryForm() {
    const router = useRouter();
    const form = useForm<z.infer<typeof categoryFormSchema>> ({
        resolver: zodResolver(categoryFormSchema),
        defaultValues: { name: "", description: ""}
    });
    const { isSubmitting } = useFormState({ control: form.control});

    return (
        <Form {...form}>
            <form
            className="space-y-3"
            onSubmit={form.handleSubmit(async (values) => {
                const result = await createCategory(values);
                if (!result.ok) {
                    toast.error(result.error);
                    return;
                }
                toast.success("Category saved");
                form.reset();
                router.refresh();
            })}
            >

                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Category</FormLabel>
                            <FormControl>
                                <Input {...field}/>
                            </FormControl>
                            <FormMessage/>
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Description</FormLabel>
                            <FormControl>
                                <Input {...field} value={field.value ?? ""}/>
                            </FormControl>
                            <FormMessage/>
                        </FormItem>
                    )}
                />

                <Button type="submit" isDisabled={isSubmitting}>
                    Save category
                </Button>

            </form>
        </Form>
    )
}




export function TagForm() {
    const router = useRouter();
    const form = useForm<z.infer<typeof tagFormSchema>> ({
        resolver: zodResolver(tagFormSchema),
        defaultValues: { name: ""}
    });
    const { isSubmitting } = useFormState({ control: form.control});

    return (
        <Form {...form}>
            <form
            className="space-y-3"
            onSubmit={form.handleSubmit(async (values) => {
                const result = await createTag(values.name);
                if (!result.ok) {
                    toast.error(result.error);
                    return;
                }
                toast.success("Tag saved");
                form.reset();
                router.refresh();
            })}
            >
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Tag</FormLabel>
                            <FormControl>
                                <Input {...field}/>
                            </FormControl>
                            <FormMessage/>
                        </FormItem>
                    )}
                />

                <Button type="submit" isDisabled={isSubmitting}>
                    Save tag
                </Button>

            </form>
        </Form>
    )
}