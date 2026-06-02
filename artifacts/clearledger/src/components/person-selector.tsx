import { useState } from "react";
import { useListPeople, useCreatePerson, getListPeopleQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface PersonSelectorProps {
  value?: number;
  onChange: (value: number) => void;
  error?: boolean;
}

export function PersonSelector({ value, onChange, error }: PersonSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { data: people = [] } = useListPeople({ query: { queryKey: getListPeopleQueryKey() } });
  
  const createPerson = useCreatePerson();

  const handleCreate = () => {
    if (!search.trim()) return;
    createPerson.mutate(
      { data: { name: search.trim() } },
      {
        onSuccess: (newPerson) => {
          queryClient.invalidateQueries({ queryKey: getListPeopleQueryKey() });
          onChange(newPerson.id);
          setOpen(false);
          setSearch("");
        },
      }
    );
  };

  const selectedPerson = people.find((p) => p.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", error && "border-destructive", !value && "text-muted-foreground")}
        >
          {value ? selectedPerson?.name : "Select person..."}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput 
            placeholder="Search or create person..." 
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            <CommandEmpty>
              <div className="flex flex-col items-center justify-center p-4 gap-2">
                <span className="text-sm text-muted-foreground">No person found.</span>
                {search.trim() && (
                  <Button size="sm" onClick={handleCreate} disabled={createPerson.isPending}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create "{search}"
                  </Button>
                )}
              </div>
            </CommandEmpty>
            <CommandGroup>
              {people.map((person) => (
                <CommandItem
                  key={person.id}
                  value={person.name}
                  onSelect={() => {
                    onChange(person.id);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === person.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {person.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
