# Historical Lumo prototype

This directory contains the pre-redesign browser implementation and background modules preserved for historical inspection only.

It is not the new framework implementation, is not a compatibility runtime, and MUST NOT be imported by the new compiler, runtime, CLI or examples. Its syntax and global APIs are unsupported by the new ZTMF v1 design. The prototype will be retired when the replacement implementation reaches the corresponding acceptance gate.

Do not copy this code into new modules without a separate security review. In particular, its parser, HTML insertion and lifecycle behavior were not designed as the new framework's security contract.
