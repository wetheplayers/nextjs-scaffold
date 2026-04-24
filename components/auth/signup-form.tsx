'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema'
import { z } from 'zod'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
})

type FormValues = z.infer<typeof schema>

export function SignupForm() {
  const [submitted, setSubmitted] = useState(false)
  const successRef = useRef<HTMLParagraphElement>(null)

  const form = useForm<FormValues>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { email: '', password: '' },
  })

  const { isSubmitting } = form.formState

  useEffect(() => {
    if (submitted) successRef.current?.focus()
  }, [submitted])

  async function onSubmit(values: FormValues) {
    try {
      const supabase = createClient()
      const { data, error } = await supabase.auth.signUp({
        ...values,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (error) {
        toast.error(error.message)
        return
      }
      // Supabase returns { user: null, error: null } when the email is already
      // registered and confirmed — no confirmation email is sent. Treat as an error
      // so the user isn't left waiting for a mail that will never arrive.
      if (!data.user) {
        toast.error('An account with this email already exists. Try logging in.')
        return
      }
      setSubmitted(true)
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  if (submitted) {
    return (
      <p
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="text-muted-foreground text-sm outline-none"
      >
        Check your email for a confirmation link to finish signing up.
      </p>
    )
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
        <fieldset disabled={isSubmitting} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input type="email" autoComplete="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Password</FormLabel>
                <FormControl>
                  <Input type="password" autoComplete="new-password" {...field} />
                </FormControl>
                <FormDescription>Minimum 8 characters.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className="w-full">
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </fieldset>
      </form>
    </Form>
  )
}
