'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import styles from './role-stage.module.css';

export type Role = 'client' | 'producer';

export type RoleStageProps = {
  hoveredRole: Role | null;
  selectedRole: Role | null;
  onSelect?: (role: Role) => void;
  onHoverChange?: (role: Role | null) => void;
  children?: ReactNode;
};

const people = {
  producer: {
    src: '/personajes/productor-idle.webp',
    name: 'Productor',
    detail: 'Publica tu cosecha',
  },
  client: {
    src: '/personajes/cliente-idle.webp',
    name: 'Cliente',
    detail: 'Pide en el mercado',
  },
} as const;

function Person({
  role,
  selected,
  selectable,
  onSelect,
}: {
  role: Role;
  selected: boolean;
  selectable: boolean;
  onSelect?: (role: Role) => void;
}) {
  const person = people[role];
  const className = `${styles.person} ${styles[role]} ${selected ? styles.chosen : ''}`;
  const pose = (
    <>
      <span className={styles.zoom}>
        <span className={styles.shadow} />
        <Image
          src={person.src}
          alt=""
          width={800}
          height={1200}
          aria-hidden
          priority
          className={styles.pose}
          sizes="(max-width: 767px) 46vw, 420px"
        />
      </span>
      {selectable && (
        <span className={styles.caption}>
          <strong>{person.name}</strong>
          <small>{selected ? 'Así te registras' : person.detail}</small>
        </span>
      )}
    </>
  );
  if (!selectable) {
    return (
      <div className={className} aria-hidden="true">
        {pose}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={className}
      aria-pressed={selected}
      onClick={() => onSelect?.(role)}
    >
      <span className="pixel-icon" hidden />
      {pose}
    </button>
  );
}

export function RoleStage({ selectedRole, onSelect, children }: RoleStageProps) {
  const selectable = onSelect != null;
  const open = selectedRole != null;
  return (
    <div className={open ? `${styles.stage} ${styles.open}` : styles.stage}>
      <Person
        role="producer"
        selected={selectedRole === 'producer'}
        selectable={selectable}
        onSelect={onSelect}
      />
      <div className={styles.slot}>{children}</div>
      <Person
        role="client"
        selected={selectedRole === 'client'}
        selectable={selectable}
        onSelect={onSelect}
      />
    </div>
  );
}
