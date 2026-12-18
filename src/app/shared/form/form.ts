import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { Categories } from '../../api/categories/categories';
import { Category, Priority, Ticket, TicketStatus, User } from '../../api/tickets/ticket.model';
import { SelectModule } from 'primeng/select';
import { UserService } from '../../api/users/user.service';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { TicketsService } from '../../api/tickets/tickets.service';
import { trimmedMinLength } from '../castom-validators/trimmedMinLength';
import { urgentDescriptionValidator } from '../castom-validators/urgentDescriptionValidator';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';


@Component({
  imports: [ReactiveFormsModule, InputTextModule, ButtonModule, SelectModule, DatePickerModule, TextareaModule,ConfirmDialogModule],
  selector: 'app-form',
  styleUrl: './form.scss',
  templateUrl: './form.html',
  providers: [MessageService, ConfirmationService]
})
export class Form {
  categoriesService = inject(Categories)
  ticketsService = inject(TicketsService)
  userService = inject(UserService)
  TicketInterface = signal<Ticket[] | null>([])
  categories = signal<Category[]>([])
  usersInterface = signal<User[] | null>([])
  ticketCreated = output<Ticket>()
  ticket = input<Ticket | null>(null)
  upData = output<Ticket>()
  closeDialog=output()

  isSubmitting = signal(false)
  // visible=input()
  /** */
  status = [
    { label: 'Yangi', value: 'new', tone: 'info' },
    { label: 'Jarayonda', value: 'in_progress', tone: 'warning' },
    { label: 'Hal qilingan', value: 'solved', tone: 'success' },
    { label: 'Yopilgan', value: 'closed', tone: 'neutral' },
  ]

  priority = [
    { label: 'Shoshilinch', value: 'urgent' },
    { label: 'Yuqori', value: 'high' },
    { label: 'Oʻrta', value: 'medium' },
    { label: 'Past', value: 'low' },
  ]
  /** */
  fb = inject(FormBuilder)
  form = this.fb.nonNullable.group({
    title: this.fb.nonNullable.control('', [Validators.required, trimmedMinLength(5), Validators.maxLength(100)]),
    description: this.fb.nonNullable.control('', [Validators.maxLength(200)]),
    status: this.fb.nonNullable.control<TicketStatus>('new'),
    priority: this.fb.nonNullable.control<Priority | null>(null, Validators.required),
    category: this.fb.nonNullable.control('', Validators.required),
    requesterId: this.fb.nonNullable.control<number | null>(null),
    assigneeId: this.fb.nonNullable.control<number | null>(null),
    createdAt: this.fb.nonNullable.control(''),
    updatedAt: this.fb.nonNullable.control(''),
  },
    {
      validators: urgentDescriptionValidator()
    }
  )
  /** */
  ngOnInit() {
    this.categoriesService.getAllCategories().subscribe((data) => {
      return this.categories.set(data)
    })
    this.userService.getAll().subscribe((data) => this.usersInterface.set(data))
  }
  /** */
  chan() {
    return this.form.valueChanges
  }
  constructor() {
    this.chan().subscribe((v) => {
      console.log(v);
    })

    effect(() => {
      console.log('Gjke', this.ticket());
      const upData = this.ticket()
      if (upData) {
        this.form.patchValue({
          title: upData.title,
          description: upData.description,
          status: upData.status,
          priority: upData.priority,
          category: upData.category,
          requesterId: upData.requesterId,
          assigneeId: upData.assigneeId,
          createdAt: upData.createdAt,
          updatedAt: upData.updatedAt
        })
      }
    })
  }
  /** */
  technician = computed(() => this.usersInterface()?.filter(user => user.role === 'technician'))
  requester = computed(() => this.usersInterface()?.filter(u => u.role === 'requester'))
  /** */

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched()
      return
    }
    this.isSubmitting.set(true)
    new Date()
    const formValue = this.form.getRawValue()
    
    const value = {
      ...formValue,
      createdAt: new Date(formValue.createdAt).toISOString(),
      updatedAt: new Date().toISOString(),
    } as Omit<Ticket, "id">

    const ticket = this.ticket()
    if (ticket) {
      this.ticketsService.upData(ticket.id, value).subscribe((data) => {
        this.upData.emit(data)
        this.isSubmitting.set(false)
      })
    } else {
      this.ticketsService.createTicket(value).subscribe((data) => {
        this.ticketCreated.emit(data)
        this.isSubmitting.set(false)
      })
    }
    this.form.reset()
    console.log(this.form.getRawValue());
  }
  /** */
  private confirmationService = inject(ConfirmationService);
  private messageService = inject(MessageService);
  confirm() {
    // this.visible
    if(this.form.dirty && this.ticket()){
      this.confirmationService.confirm({
        header: 'Tasdiqlash',
        message: "Saqlanmagan o'zgarishlar mavjud. Dialogni yopmoqchimisiz?",
        icon: 'pi pi-exclamation-circle',
        rejectButtonProps: {
          label: 'Cancel',
          icon: 'pi pi-times',
          variant: 'outlined',
          size: 'small'
        },
        acceptButtonProps: {
          label: 'Save',
          icon: 'pi pi-check',
          size: 'small'
        },
        accept: () => {
          // this.messageService.add({ severity: 'info', summary: 'Confirmed', detail: 'You have accepted', life: 3000 });
          this.closeDialog.emit();
        },
      });
    }
  }
}
