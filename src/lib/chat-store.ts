import "server-only";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth-guards";
import { prisma } from "@/lib/prisma";

const COOKIE = "lumina_chayt";
const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 400;

export type ChatOwner = {
  userId: string | null;
  guestId: string | null;
};

function ownedBy(owner: ChatOwner) {
  if (owner.userId) return { userId: owner.userId };
  if (owner.guestId) return { guestId: owner.guestId };
  // A missing owner must never match a guest thread.
  return { guestId: "__missing_guest_owner__" };
}

export async function chatOwner(): Promise<ChatOwner> {
  const user = await currentUser();
  if (user) return { userId: user.id, guestId: null };

  const jar = await cookies();
  let guestId = jar.get(COOKIE)?.value;

  if (!guestId || !/^[\w-]{16,80}$/.test(guestId)) {
    guestId = randomUUID();
    jar.set(COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: GUEST_COOKIE_MAX_AGE,
    });
  }

  return { userId: null, guestId };
}

export async function listChats(owner: ChatOwner) {
  return prisma.chatThread.findMany({
    where: ownedBy(owner),
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: { id: true, title: true, updatedAt: true },
  });
}

export async function loadChat(owner: ChatOwner, id: string) {
  const thread = await prisma.chatThread.findFirst({
    where: { id, ...ownedBy(owner) },
    select: {
      id: true,
      title: true,
      messages: {
        orderBy: { createdAt: "desc" },
        take: 40,
        select: { id: true, role: true, content: true },
      },
    },
  });

  if (!thread) return null;
  return { ...thread, messages: thread.messages.reverse() };
}

export async function saveUserTurn(
  owner: ChatOwner,
  threadId: string | undefined,
  content: string,
) {
  const title = content.slice(0, 64).trim() || "New chat";

  const thread = threadId
    ? await prisma.chatThread.findFirst({
        where: { id: threadId, ...ownedBy(owner) },
        select: { id: true, title: true },
      })
    : await prisma.chatThread.create({
        data: {
          title,
          userId: owner.userId,
          guestId: owner.guestId,
        },
        select: { id: true, title: true },
      });

  if (!thread) return null;

  const messages = await prisma.$transaction(async (tx) => {
    await tx.chatMessage.create({
      data: { threadId: thread.id, role: "user", content },
    });

    await tx.chatThread.update({
      where: { id: thread.id },
      data: {
        updatedAt: new Date(),
        ...(thread.title === "New chat" ? { title } : {}),
      },
    });

    const rows = await tx.chatMessage.findMany({
      where: { threadId: thread.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { role: true, content: true },
    });

    return rows.reverse().filter(
      (item) => item.role === "user" || item.role === "assistant",
    );
  });

  return { id: thread.id, messages };
}

export async function dropLastUserTurn(threadId: string) {
  const last = await prisma.chatMessage.findFirst({
    where: { threadId, role: "user" },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });

  if (last) {
    await prisma.chatMessage.deleteMany({
      where: { id: last.id, threadId, role: "user" },
    });
  }

  const count = await prisma.chatMessage.count({ where: { threadId } });
  if (count === 0) {
    await prisma.chatThread.deleteMany({ where: { id: threadId } });
  }
}

export async function saveAssistantTurn(threadId: string, content: string) {
  const text = content.trim();
  if (!text) return;

  await prisma.$transaction([
    prisma.chatMessage.create({
      data: { threadId, role: "assistant", content: text },
    }),
    prisma.chatThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    }),
  ]);
}


// import "server-only";
// import { cookies } from "next/headers";
// import { currentUser } from "@/lib/auth-guards";
// import { prisma } from "@/lib/prisma";

// const COOKIE = "lumina_chayt"

// export async function chatOwner() {
//     const user = await currentUser();
//     if (user) return { userId: user.id, guestId: null as string | null};
//     const jar = await cookies();
//     let guestId = jar.get(COOKIE)?.value;
//     if (!guestId || !/^[\w-]{16,80}$/.test(guestId)) {
//         guestId = crypto.randomUUID();
//         jar.set(COOKIE, guestId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV
//             === "production", path: "/", maxAge: 60 * 60 * 24 * 400 });
//     }
//     return { userId: null, guestId};
// }

// function ownedBy(owner: { userId: string | null; guestId: string | null}) {
//     return owner.userId ? { userId: owner.userId } : { guestId: owner.guestId ?? ""};
// }

// export async function listChats(owner: { userId: string | null; guestId: string | null}) {
//     return prisma.chatThread.findMany({
//         where: ownedBy(owner),
//         orderBy: { updatedAt: "desc"},
//         take: 30,
//         select: { id: true, title: true, updatedAt: true},
//     });
// }


// export async function loadChat(owner: { userId: string | null; guestId: string | null }, id: string) {
//     const thread = await prisma.chatThread.findFirst({
//         where: { id, ...ownedBy(owner)},
//         select: {
//             id: true,
//             title: true,
//             messages: { orderBy: { createdAt: "asc"}, take: 40, select: { id: true, role: true,
//                 content: true }},
//         },
//     });
//     return thread;
// }


// export async function saveUserTurn(owner: { userId: string | null; guestId: string | null },
// threadId: string | undefined, content: string ) {
//     const title = content.slice(0, 64);
//     const thread = threadId 
//         ? await prisma.chatThread.findFirst({ where: { id: threadId, ...ownedBy(owner)}, select:
//             {id: true, title: true}})
//         : await prisma.chatThread.create({
//         data: { title, userId: owner.userId, guestId: owner.guestId },
//         select: { id: true, title: true},
//     });

//     if (!thread) return null;
//     await prisma.chatMessage.create({ data: { threadId: thread.id, role: "user", content }});
//     await prisma.chatThread.update({ where: { id: thread.id }, data: { title: thread.title}});
//     const history = await prisma.chatMessage.findMany({
//         where: { threadId: thread.id},
//         orderBy: { createdAt: "desc"},
//         take: 12,
//         select: { role: true, content: true},
//     });

//     return { id: thread.id, messages: history.reverse().filter((item) => item.role === "user"
//     || item.role === "assistant")};

// }




// export async function dropLastUserTurn(threadId: string) {
//     const last = await prisma.chatMessage.findFirst({ where: { threadId, role: "user"},
//     orderBy: { createdAt: "desc"}, select: {id: true} });
//     if (last) await prisma.chatMessage.delete({ where: { id: last.id } });
//     const count = await prisma.chatMessage.count({ where: { threadId } });
//     if (count === 0) await prisma.chatThread.delete({ where: { id: threadId } });
// }

// export async function saveAssistantTurn(threadId: string, content: string) {
//     const text = content.trim();
//     if (!text) return;
//     await prisma.chatMessage.create({ data: { threadId, role: "assistant", content: text } });
//     await prisma.chatThread.update({ where: { id: threadId }, data: { updatedAt: new Date() } });
// }

