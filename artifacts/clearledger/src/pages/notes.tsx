import { AppLayout } from "@/components/layout";
import {
  useListNotes,
  getListNotesQueryKey,
  useCreateNote,
  useUpdateNote,
  useDeleteNote,
} from "@workspace/api-client-react";
import { formatDate } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Pencil } from "lucide-react";

const noteSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().optional(),
});

export default function Notes() {
  const { data: notes = [], isLoading } = useListNotes({
    query: { queryKey: getListNotesQueryKey() },
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();

  const createForm = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: "", content: "" },
  });

  const editForm = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { title: "", content: "" },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListNotesQueryKey() });

  const onCreate = (values: z.infer<typeof noteSchema>) => {
    createNote.mutate(
      { data: { title: values.title, content: values.content ?? "" } },
      {
        onSuccess: () => {
          invalidate();
          setCreateOpen(false);
          createForm.reset();
          toast({ title: "Note saved" });
        },
      }
    );
  };

  const onEdit = (values: z.infer<typeof noteSchema>) => {
    if (!editId) return;
    updateNote.mutate(
      { id: editId, data: { title: values.title, content: values.content ?? "" } },
      {
        onSuccess: () => {
          invalidate();
          setEditId(null);
          toast({ title: "Note updated" });
        },
      }
    );
  };

  const onDelete = (id: number) => {
    if (!confirm("Delete this note?")) return;
    deleteNote.mutate(
      { id },
      {
        onSuccess: () => {
          invalidate();
          toast({ title: "Note deleted" });
        },
      }
    );
  };

  const openEdit = (note: { id: number; title: string; content: string }) => {
    setEditId(note.id);
    editForm.reset({ title: note.title, content: note.content });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Notes</h2>
            <p className="text-muted-foreground mt-1">Freie Notizen und Erinnerungen.</p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> New Note
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Note</DialogTitle>
              </DialogHeader>
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-4">
                  <FormField
                    control={createForm.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input placeholder="E.g. Max owes me for the concert" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Content (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Details, context, reminders..."
                            className="min-h-[120px] resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={createNote.isPending}>
                    {createNote.isPending ? "Saving..." : "Save Note"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading...</div>
        ) : notes.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">No notes yet. Create one above.</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {notes.map((note) => (
              <Card key={note.id} className="flex flex-col">
                <CardContent className="p-5 flex flex-col flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base leading-tight flex-1">{note.title}</h3>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(note)}
                        className="h-7 w-7"
                      >
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(note.id)}
                        className="h-7 w-7"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </div>
                  {note.content && (
                    <p className="text-sm text-muted-foreground mt-2 flex-1 whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-4 pt-3 border-t border-border">
                    {formatDate(note.updatedAt)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={editId !== null} onOpenChange={(open) => !open && setEditId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Note</DialogTitle>
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEdit)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <Textarea className="min-h-[120px] resize-none" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={updateNote.isPending}>
                  {updateNote.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
