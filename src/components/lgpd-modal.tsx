'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';

interface LgpdModalProps {
  isOpen: boolean;
  onAccept: () => void;
}

export function LgpdModal({ isOpen, onAccept }: LgpdModalProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col p-6">
        <DialogHeader>
          <DialogTitle>Termos de Uso e Política de Privacidade</DialogTitle>
          <DialogDescription>
            Leia atentamente nossos termos para continuar utilizando o aplicativo.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 bg-muted/30 p-4 rounded-md border mt-2">
          <div className="space-y-4 text-sm text-muted-foreground pr-4">
            <h3 className="font-semibold text-foreground">Política de Privacidade</h3>
            <p>
              O Meu Orçamento, em conformidade com a Lei Geral de Proteção de Dados (LGPD - Lei nº 13.709/2018), 
              compromete-se a proteger e respeitar a sua privacidade. Seus dados pessoais (como nome, e-mail, telefone 
              e informações da empresa) são coletados exclusivamente para a prestação do serviço de gestão de orçamentos, 
              garantindo que não serão compartilhados, vendidos ou alugados para terceiros sem o seu consentimento explícito.
            </p>
            <h3 className="font-semibold text-foreground mt-4">Termos de Uso</h3>
            <p>
              Ao utilizar este aplicativo, você concorda que:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Você é o único responsável pelos dados e orçamentos inseridos na plataforma.</li>
              <li>Podemos usar cookies e tecnologias semelhantes para garantir o funcionamento do aplicativo.</li>
              <li>A exclusão da sua conta acarretará na perda permanente de todos os orçamentos e dados associados, 
                  que não poderão ser recuperados.</li>
              <li>Reservamo-nos o direito de suspender o acesso em casos de violação destes termos ou atividades suspeitas.</li>
            </ul>
            <p className="mt-4">
              Você pode acessar e excluir seus dados a qualquer momento, através do menu Configurações da sua conta.
            </p>
          </div>
        </ScrollArea>
        <div className="flex items-center space-x-2 mt-4">
          <Checkbox 
            id="terms-lgpd" 
            checked={agreed} 
            onCheckedChange={(c) => setAgreed(c === true)} 
          />
          <label
            htmlFor="terms-lgpd"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Eu li e concordo com os Termos de Uso e a Política de Privacidade.
          </label>
        </div>
        <DialogFooter className="mt-6">
          <Button onClick={onAccept} disabled={!agreed} className="w-full sm:w-auto">
            Confirmar e Continuar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
