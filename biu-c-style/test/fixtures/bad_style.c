/*********** //>> 5.0.2
 * Name:
 * ID: 1
 *********/
#include <stdio.h>
#define SIZE 5

struct Node
{
    int value;
    struct Node *next;
};

/* Prints the list */
void printList(struct Node *head);
int test(int number);

// This is a long comment //>> 5.0.4
// that continues here
int main(void)
{
    struct Node *head = NULL;
    int value = 1;
    if (head != NULL) {  //>> 6.0.4
        value = 2;
    }
  // misplaced indentation //>> 5.0.4
    value = 3;
    if (head->next == 0) //>> 3.0.4
    {
        head->next = 0; //>> 3.0.4
    }
    if (value > 0)
    {
        printf("a very very very very very very very very very very very very very very very very very very very long %d\n", value); //>> 6.0.3
    }
	value = 4; //>> 6.0.2
    /* תגובה בעברית */ //>> 5.0.1
    return 0;
}

void printList(struct Node *head)
{
    while (head != NULL)
    {
        printf("%d\n", head->value);
        head = head->next;
    }
}

int test(int number) //>> 5.0.3
{
    return number + SIZE;
}
