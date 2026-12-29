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
  selectedContactDetails: SelectedContactDetails | null;
  onConfirmContactSelection: (data: Partial<ClienteData>) => void;
  isDuplicateAlertOpen: boolean;
  setIsDuplicateAlertOpen: (isOpen: boolean) => void;
  duplicateMessage: string;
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
  selectedContactDetails,
  onConfirmContactSelection,
  isDuplicateAlertOpen,
  setIsDuplicateAlertOpen,
  duplicateMessage,
  isApiNotSupportedAlertOpen,
  setIsApiNotSupportedAlertOpen,
}: ContactImportModalsProps) {
  const [selectedTel, setSelectedTel] = useState<string | undefined>(undefined);
  const [selectedEmail, setSelectedEmail] = useState<string | undefined>(undefined);
  const [selectedAddress, setSelectedAddress] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (selectedContactDetails) {
      setSelectedTel(selectedContactDetails.tel[0]);
      setSelectedEmail(selectedContactDetails.email[0]);
      setSelectedAddress(selectedContactDetails.address[0]);
    }
  }, [selectedContactDetails]);

  const handleConfirm = () => {
    const data: Partial<ClienteData> = {};
    if (selectedContactDetails?.name?.length) data.nome = selectedContactDetails.name[0];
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
            {selectedContactDetails?.name?.[0] ? <p className="font-medium">{selectedContactDetails.name[0]}</p> : null}
            {renderOptions('Telefone', selectedContactDetails?.tel ?? [], selectedTel, setSelectedTel, formatPhoneNumber)}
            {renderOptions('E-mail', selectedContactDetails?.email ?? [], selectedEmail, setSelectedEmail)}
            {renderOptions('Endereço', selectedContactDetails?.address ?? [], selectedAddress, setSelectedAddress, formatAddress)}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button onClick={handleConfirm}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDuplicateAlertOpen} onOpenChange={setIsDuplicateAlertOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cliente já cadastrado</AlertDialogTitle>
            <AlertDialogDescription>{duplicateMessage}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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

export function AgendaContactsModal({
  open,
  setOpen,
  contacts,
  onSelect,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  contacts: any[];
  onSelect: (c: any) => void;
}) {
  const [busca, setBusca] = useState('');
  // Teclado (APK/Chrome): o dialogo padrao e centralizado (top-50%) com
  // max-h-92dvh; ao subir o teclado a area util encolhe, cabecalho/busca/
  // rodape (shrink-0) espremem a lista (flex-1 min-h-0) ate sumir e sobra
  // so o overlay cinza. Ancorar no topo com altura = visualViewport real.
  const [vvH, setVvH] = useState<number | null>(null);
  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    const upd = () => setVvH(vv ? Math.round(vv.height) : window.innerHeight);
    upd();
    vv?.addEventListener('resize', upd);
    vv?.addEventListener('scroll', upd);
    window.addEventListener('resize', upd);
    return () => { vv?.removeEventListener('resize', upd); vv?.removeEventListener('scroll', upd); window.removeEventListener('resize', upd); };
  }, [open]);
  const nomeDe = (c: any) => c?.name?.display || c?.nome || c?.name || '';
  const telDe = (c: any) => c?.phones?.[0]?.number || c?.telefone || '';
  const filtrados = contacts.filter((c) =>
    `${nomeDe(c)} ${telDe(c)}`.toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="flex w-[calc(100vw-1rem)] max-w-md flex-col gap-3 overflow-hidden p-4 sm:max-w-md"
        style={{ top: 8, transform: 'translateX(-50%)', height: vvH ? Math.max(280, vvH - 16) : 'calc(100dvh - 16px)', maxHeight: vvH ? Math.max(280, vvH - 16) : 'calc(100dvh - 16px)' }}
      >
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
                key={`${telDe(c)}-${i}`}
                type="button"
                className="flex w-full flex-col rounded-lg border px-3 py-2 text-left active:bg-muted"
                onClick={() => { setOpen(false); onSelect(c); }}
              >
                <span className="font-medium">{nomeDe(c)}</span>
                <span className="text-sm text-muted-foreground">{telDe(c)}</span>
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
