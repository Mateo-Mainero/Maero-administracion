export interface Client {
  id?: string | number;
  _id?: string;
  name: string;
  contact?: string;
  email?: string;
  businessName?: string;
  address?: string;
  phone?: string;
  zone?: string;
  notes?: string;
  groupId?: string | number;
  sheetHeaders?: any[];
  sheet?: any;
}

export interface ClientGroup {
  id: string | number;
  _id?: string;
  name: string;
  clients: Client[];
  clientObjects?: Client[];
}

export interface ExtendedClient extends Client {
  _id?: string;
  id?: string | number;
}

export interface ExtendedClientGroup extends ClientGroup {
  _id?: string;
  id: string | number;
  clientObjects?: ExtendedClient[];
}
