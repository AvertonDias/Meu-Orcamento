'use client';

import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { ClienteData } from '@/lib/types';

export interface SelectedContactDetails {
  name: string[];
  tel: string[];
  email: string[];
  address: string[];
}

interface ContactImportModalsProps {
  isContactSelectionModalOpen: boolean;
  setIsContactSelectionModalOpen: (isOpen: boolean) => void;
  contactDetails: SelectedContactDetails | null;
  onConfirmContactSelection: (data: Partial<ClienteData>) => void;
  isApiNotSupportedAlertOpen: boolean;
  setIsApiNotSupportedAlertOpen: (isOpen: boolean) => void;
}

function formatPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
}

function formatAddress(address: string): string {
  return address.replace(/\n/g, ', ');
}

export function ContactImportModals({
  isContactSelectionModalOpen,
  setIsContactSelectionModalOpen,
  contactDetails,
  onConfirmContactSelection,
  isApiNotSupportedAlertOpen,
  setIsApiNotSupportedAlertOpen,
}: ContactImportModalsProps) {
  const [selectedTel, setSelectedTel] = useState<string | undefined>(undefined);
  const [selectedEmail, setSelectedEmail] = useState<string | undefined>(undefined);
  const [selectedAddress, setSelectedAddress] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (contactDetails) {
      setSelectedTel(contactDetails.tel[0]);
      setSelectedEmail(contactDetails.email[0]);
      setSelectedAddress(contactDetails.address[0]);
    }
  }, [contactDetails]);

  const handleConfirm = () => {
    const data: Partial<ClienteData> = {};
    if (contactDetails?.name?.length) data.nome = contactDetails.name[0];
    if (selectedTel) data.telefones = [{ nome: 'Principal', numero: formatPhoneNumber(selectedTel) }];
    if (selectedEmail) data.email = selectedEmail;
    if (selectedAddress) data.endereco = formatAddress(selectedAddress);
    onConfirmContactSelection(data);
  };

  const renderOptions = (
    label: string,
    options: string[],
    value: string | undefined,
    onChange: (v: string) => void,
    format: (v: string) => string = (v) => v,
  ) =>
    options.length > 0 ? (
      <div className="space-y-2">
        <Label>{label}</Label>
        <RadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <div key={option} className="flex items-center gap-2">
              <RadioGroupItem value={option} id={`${label}-${option}`} />
              <Label htmlFor={`${label}-${option}`} className="font-normal">{format(option)}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    ) : null;

  return (
    <>
      <Dialog open={isContactSelectionModalOpen} onOpenChange={setIsContactSelectionModalOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Selecionar dados do contato</DialogTitle>
            <DialogDescription>Escolha quais dados deseja importar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {contactDetails?.name?.[0] ? <p className="font-medium">{contactDetails.name[0]}</p> : null}
            {renderOptions('Telefone', contactDetails?.tel ?? [], selectedTel, setSelectedTel, formatPhoneNumber)}
            {renderOptions('E-mail', contactDetails?.email ?? [], selectedEmail, setSelectedEmail)}
            {renderOptions('Endereço', contactDetails?.address ?? [], selectedAddress, setSelectedAddress, formatAddress)}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button onClick={handleConfirm}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isApiNotSupportedAlertOpen} onOpenChange={setIsApiNotSupportedAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Função indisponível</AlertDialogTitle>
            <AlertDialogDescription>
              Seu navegador não suporta a importação de contatos. Use o aplicativo ou um navegador compatível.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export interface AgendaContact {
  nome: string;
  telefone: string;
}

export function AgendaContactsModal({
  open,
  setOpen,
  contacts,
  onSelect,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  contacts: AgendaContact[];
  onSelect: (c: AgendaContact) => void;
}) {
  const [busca, setBusca] = useState('');
  const filtrados = contacts.filter((c) =>
    `${c.nome} ${c.telefone}`.toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1rem)] max-w-md flex-col gap-3 overflow-hidden p-4 sm:max-w-md">
        <DialogHeader className="shrink-0 text-left">
          <DialogTitle>Contatos da agenda</DialogTitle>
          <DialogDescription>Toque em um contato para preencher o cadastro.</DialogDescription>
        </DialogHeader>
        <Input
          className="h-11 shrink-0 text-base"
          placeholder="Buscar contato..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1">
          <div className="space-y-1">
            {filtrados.map((c, i) => (
              <button
                key={`${c.telefone}-${i}`}
                type="button"
                className="flex w-full flex-col rounded-lg border px-3 py-2 text-left active:bg-muted"
                onClick={() => onSelect(c)}
              >
                <span className="font-medium">{c.nome}</span>
                <span className="text-sm text-muted-foreground">{c.telefone}</span>
              </button>
            ))}
            {filtrados.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Nenhum contato encontrado.</p>
            ) : null}
          </div>
        </div>
        <DialogFooter className="shrink-0">
          <DialogClose asChild>
            <Button variant="outline">Fechar</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
